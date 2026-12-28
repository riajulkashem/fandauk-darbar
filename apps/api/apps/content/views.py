"""Content API: pages/notices/gallery (public read, editor writes),
contact messages (public create, editor review), and composite JSON
endpoints shaped exactly like the frontend content repository."""

import json
import mimetypes
import re
import uuid
from pathlib import Path

from django.db.models import Prefetch
from django.http import Http404, HttpResponse, StreamingHttpResponse
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

ALLOWED_IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_IMAGE_BYTES = 10 * 1024 * 1024
ALLOWED_VIDEO_EXTS = {".mp4"}
ALLOWED_VIDEO_TYPES = {"video/mp4"}
MAX_VIDEO_BYTES = 100 * 1024 * 1024
ALLOWED_AUDIO_EXTS = {".mp3", ".m4a", ".ogg", ".wav"}
ALLOWED_AUDIO_TYPES = {
    "audio/mpeg",
    "audio/mp3",
    "audio/mp4",
    "audio/x-m4a",
    "audio/m4a",
    "audio/aac",
    "audio/ogg",
    "audio/wav",
    "audio/x-wav",
}
MAX_AUDIO_BYTES = 50 * 1024 * 1024
# Composite section documents (hero/lineage/gallery media/...) are small
# JSON blobs edited from the CMS; cap their size and string length so a
# malformed or copied-in giant payload cannot break public renders.
MAX_COMPOSITE_BYTES = 256 * 1024
MAX_COMPOSITE_STRING = 50_000


def _composite_payload_error(payload):
    """Return (message, status) when a composite payload is out of bounds."""
    try:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    except (TypeError, ValueError):
        return "Payload is not valid JSON.", status.HTTP_400_BAD_REQUEST
    if len(raw) > MAX_COMPOSITE_BYTES:
        return "Payload is too large.", status.HTTP_413_REQUEST_ENTITY_TOO_LARGE

    def too_long(value):
        if isinstance(value, str):
            return len(value) > MAX_COMPOSITE_STRING
        if isinstance(value, dict):
            return any(too_long(v) for v in value.values())
        if isinstance(value, list):
            return any(too_long(v) for v in value)
        return False

    if too_long(payload):
        return "A text value is too long.", status.HTTP_400_BAD_REQUEST
    return None


def _serve_storage_file(storage_file, request, content_type, cache_control):
    """Stream a stored file with HTTP Range support (206 partial content).

    Django's FileResponse does not answer Range requests; iOS Safari
    refuses to play/seek HTML5 audio without byte-range responses, so
    audio and gallery media are streamed through this helper.
    """
    try:
        size = storage_file.size
    except Exception as exc:
        raise Http404 from exc
    start, end = 0, size - 1
    code = 200
    range_header = (request.META.get("HTTP_RANGE") or "").strip()
    match = re.match(r"^bytes=(\d*)-(\d*)$", range_header) if range_header else None
    if match and (match.group(1) or match.group(2)):
        if match.group(1):
            start = int(match.group(1))
            end = int(match.group(2)) if match.group(2) else size - 1
        else:
            suffix = int(match.group(2))
            start = max(0, size - suffix)
            end = size - 1
        if start >= size or start > end:
            resp = HttpResponse(status=status.HTTP_416_REQUESTED_RANGE_NOT_SATISFIABLE)
            resp["Content-Range"] = f"bytes */{size}"
            return resp
        end = min(end, size - 1)
        code = 206

    length = max(0, end - start + 1)

    def stream():
        if request.method == "HEAD":
            return
        fh = storage_file.open("rb")
        try:
            fh.seek(start)
            remaining = length
            while remaining > 0:
                chunk = fh.read(min(64 * 1024, remaining))
                if not chunk:
                    break
                remaining -= len(chunk)
                yield chunk
        finally:
            fh.close()

    resp = StreamingHttpResponse(
        stream(),
        status=code,
        content_type=content_type or "application/octet-stream",
    )
    resp["Content-Length"] = str(length)
    resp["Accept-Ranges"] = "bytes"
    if code == 206:
        resp["Content-Range"] = f"bytes {start}-{end}/{size}"
    resp["Cache-Control"] = cache_control
    return resp


def _validate_upload(upload):
    """Validate gallery upload extension, MIME type, size, and signature.

    Returns (kind, safe_filename) or raises ValueError with a plain message.
    """
    ext = Path(upload.name or "").suffix.lower()
    ctype = (getattr(upload, "content_type", "") or "").lower().split(";")[0].strip()

    if ext in ALLOWED_IMAGE_EXTS:
        if ctype not in ALLOWED_IMAGE_TYPES:
            raise ValueError("Unsupported image content type.")
        if upload.size > MAX_IMAGE_BYTES:
            raise ValueError("Image exceeds 10 MB limit.")
        header = upload.read(16)
        upload.seek(0)
        valid_sig = header.startswith(
            (b"\xff\xd8\xff", b"\x89PNG\r\n\x1a\n")
        ) or (header[:4] == b"RIFF" and header[8:12] == b"WEBP")
        if not valid_sig:
            raise ValueError("File signature does not match an allowed image format.")
        return "image", f"{uuid.uuid4().hex}{ext}"

    if ext in ALLOWED_VIDEO_EXTS:
        if ctype not in ALLOWED_VIDEO_TYPES:
            raise ValueError("Unsupported video content type.")
        if upload.size > MAX_VIDEO_BYTES:
            raise ValueError("Video exceeds 100 MB limit.")
        header = upload.read(16)
        upload.seek(0)
        if len(header) < 8 or header[4:8] != b"ftyp":
            raise ValueError("File signature does not match MP4 format.")
        return "video", f"{uuid.uuid4().hex}.mp4"

    if ext in ALLOWED_AUDIO_EXTS:
        if ctype not in ALLOWED_AUDIO_TYPES:
            raise ValueError("Unsupported audio content type.")
        if upload.size > MAX_AUDIO_BYTES:
            raise ValueError("Audio exceeds 50 MB limit.")
        header = upload.read(16)
        upload.seek(0)
        valid_sig = (
            header.startswith((b"ID3", b"OggS"))
            or (len(header) > 1 and header[0] == 0xFF and (header[1] & 0xE0) == 0xE0)
            or (len(header) >= 8 and header[4:8] == b"ftyp")
            or (header[:4] == b"RIFF" and header[8:12] == b"WAVE")
        )
        if not valid_sig:
            raise ValueError("File signature does not match an allowed audio format.")
        return "audio", f"{uuid.uuid4().hex}{ext}"

    raise ValueError(
        "Only JPEG, PNG, WebP images, MP4 videos and MP3/M4A/OGG/WAV audio are allowed."
    )

from django.db.models import Q
from django.utils import timezone

from apps.core.services import get_setting
from apps.core.viewsets import ActionPermissionMixin
from apps.users.models import Role
from apps.users.permissions import IsEditorOrSuper, ReadOnlyOrEditor, get_role

from .models import (
    Article,
    ContactMessage,
    ContentRevision,
    GalleryAlbum,
    GalleryMedia,
    HistoryEntry,
    LeadershipEntry,
    MediaAsset,
    Page,
    Tag,
)
from .serializers import (
    ArticleSerializer,
    ContactMessageSerializer,
    ContentRevisionSerializer,
    GalleryAlbumSerializer,
    HistoryEntrySerializer,
    LeadershipEntrySerializer,
    MediaAssetSerializer,
    PageSerializer,
    TagSerializer,
)

_EDITOR_ROLES = (Role.SUPER_ADMIN, Role.CONTENT_EDITOR)


def _is_editor(request) -> bool:
    return get_role(getattr(request, "user", None)) in _EDITOR_ROLES


def _publicly_visible(qs, request):
    """Draft/scheduled/expired editorial rows are editor-only.

    Anonymous/donor reads see only published rows inside their publish
    window — this replaces the old frontend-side draft filtering,
    which leaked drafts through the API itself.
    """
    if _is_editor(request):
        return qs
    now = timezone.now()
    return qs.filter(
        Q(status=Article.Status.PUBLISHED),
        Q(published_at__isnull=True) | Q(published_at__lte=now),
        Q(expires_at__isnull=True) | Q(expires_at__gt=now),
    )


class PageViewSet(viewsets.ModelViewSet):
    queryset = Page.objects.select_related("cover_image", "author").all()
    serializer_class = PageSerializer
    permission_classes = [ReadOnlyOrEditor]
    lookup_field = "slug"
    filterset_fields = ["status", "template"]
    search_fields = ["title_bn", "title_en", "excerpt_bn", "excerpt_en", "slug"]
    ordering_fields = ["sort_order", "updated_at", "created_at"]

    def get_queryset(self):
        return _publicly_visible(super().get_queryset(), self.request)

    def perform_create(self, serializer):
        author = self.request.user if _is_editor(self.request) else None
        serializer.save(author=author)

    def perform_update(self, serializer):
        _snapshot_revision("page", serializer)
        if serializer.instance.author_id is None and _is_editor(self.request):
            serializer.save(author=self.request.user)
        else:
            serializer.save()

    @action(detail=True, methods=["get"])
    def revisions(self, request, slug=None):
        if not _is_editor(request):
            return Response({"detail": "Forbidden."}, status=status.HTTP_403_FORBIDDEN)
        page = self.get_object()
        rows = ContentRevision.objects.filter(content_type="page", object_id=page.pk)
        return Response(ContentRevisionSerializer(rows, many=True).data)


def _snapshot_revision(content_type, serializer):
    instance = serializer.instance
    if instance is None:
        return
    try:
        # Fresh serializer over the (still unmodified) instance — reading
        # serializer.data here would poison the pending save.
        snapshot = dict(type(serializer)(instance, context=serializer.context).data)
    except Exception:  # noqa: BLE001 — revisioning must never block the edit
        return
    snapshot.pop("tags", None)
    ContentRevision.objects.create(
        content_type=content_type,
        object_slug=instance.slug,
        object_id=instance.pk,
        snapshot=snapshot,
        editor=serializer.context["request"].user
        if serializer.context.get("request") and serializer.context["request"].user.is_authenticated
        else None,
    )


class ArticleViewSet(viewsets.ModelViewSet):
    """Articles (notice/news/blog). ``force_kind`` powers the legacy
    /notices/ alias, which stays backward-compatible: same slugs,
    same payload plus the new editorial fields."""

    queryset = (
        Article.objects.select_related("institution", "cover_image", "author")
        .prefetch_related("tags")
        .all()
    )
    serializer_class = ArticleSerializer
    permission_classes = [ReadOnlyOrEditor]
    lookup_field = "slug"
    filterset_fields = ["kind", "status", "category", "institution__slug"]
    search_fields = ["title_bn", "title_en", "excerpt_bn", "excerpt_en", "slug"]
    ordering_fields = ["date", "published_at", "created_at", "sort_order"]
    force_kind = None

    def get_queryset(self):
        qs = super().get_queryset()
        if self.force_kind:
            qs = qs.filter(kind=self.force_kind)
        elif self.request.method == "GET" and self.request.query_params.get("kind"):
            # No project-wide filter backend is configured, so apply
            # the kind filter here (blog/news listings rely on it).
            qs = qs.filter(kind=self.request.query_params["kind"])
        return _publicly_visible(qs, self.request)

    def perform_create(self, serializer):
        defaults = {"author": self.request.user if _is_editor(self.request) else None}
        if self.force_kind:
            defaults["kind"] = self.force_kind
        serializer.save(**defaults)

    def perform_update(self, serializer):
        _snapshot_revision("article", serializer)
        if serializer.instance.author_id is None and _is_editor(self.request):
            serializer.save(author=self.request.user)
        else:
            serializer.save()

    @action(detail=True, methods=["get"])
    def revisions(self, request, slug=None):
        if not _is_editor(request):
            return Response({"detail": "Forbidden."}, status=status.HTTP_403_FORBIDDEN)
        article = self.get_object()
        rows = ContentRevision.objects.filter(content_type="article", object_id=article.pk)
        return Response(ContentRevisionSerializer(rows, many=True).data)


class NoticeViewSet(ArticleViewSet):
    """Legacy alias: /content/notices/ == articles of kind=notice."""

    force_kind = Article.Kind.NOTICE


class TagViewSet(viewsets.ModelViewSet):
    queryset = Tag.objects.all()
    serializer_class = TagSerializer
    permission_classes = [ReadOnlyOrEditor]
    lookup_field = "slug"
    search_fields = ["name_bn", "name_en", "slug"]


class MediaAssetViewSet(ActionPermissionMixin, viewsets.ModelViewSet):
    """Shared image library. Public reads see only consent-cleared
    assets; uploads/updates/deletes are editor-only (multipart)."""

    queryset = MediaAsset.objects.all()
    serializer_class = MediaAssetSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    permission_classes_by_action = {
        "GET": [AllowAny],
        "default": [IsEditorOrSuper],
    }
    filterset_fields = ["guardian_consent", "kind"]
    search_fields = ["title", "alt_bn", "alt_en", "caption_bn", "caption_en"]

    def get_queryset(self):
        qs = super().get_queryset()
        if _is_editor(self.request):
            return qs
        return qs.filter(guardian_consent=True).exclude(file="")

    def create(self, request, *args, **kwargs):
        upload = request.FILES.get("file")
        if upload is None:
            return Response(
                {"detail": "No file uploaded (field: file)."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            kind, safe_name = _validate_upload(upload)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        if kind not in ("image", "audio"):
            return Response(
                {"detail": "Media library assets must be images or audio."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        upload.name = safe_name
        asset = MediaAsset.objects.create(
            title=request.data.get("title", ""),
            file=upload,
            kind=kind,
            alt_bn=request.data.get("alt_bn", ""),
            alt_en=request.data.get("alt_en", ""),
            caption_bn=request.data.get("caption_bn", ""),
            caption_en=request.data.get("caption_en", ""),
            credit=request.data.get("credit", ""),
            guardian_consent=str(request.data.get("guardian_consent", "")).lower()
            in ("true", "1", "yes"),
        )
        return Response(
            MediaAssetSerializer(asset, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class MediaAssetFileView(APIView):
    """Serve library files with the same consent/role gate as gallery."""

    permission_classes = [AllowAny]

    def get(self, request, pk: int):
        asset = MediaAsset.objects.filter(pk=pk).first()
        if asset is None or not asset.file:
            raise Http404
        if not asset.guardian_consent and not _is_editor(request):
            raise Http404
        content_type, _ = mimetypes.guess_type(asset.file.name)
        return _serve_storage_file(
            asset.file,
            request,
            content_type or "application/octet-stream",
            "public, max-age=86400" if asset.guardian_consent else "private, no-store",
        )

    head = get


class GalleryAlbumViewSet(viewsets.ModelViewSet):
    queryset = GalleryAlbum.objects.prefetch_related("media").all()
    serializer_class = GalleryAlbumSerializer
    permission_classes = [ReadOnlyOrEditor]
    lookup_field = "album_id"
    filterset_fields = ["category", "year"]

    def get_queryset(self):
        role = get_role(getattr(self.request, "user", None))
        media_qs = GalleryMedia.objects.all()
        if role not in (Role.SUPER_ADMIN, Role.CONTENT_EDITOR):
            media_qs = media_qs.filter(guardian_consent=True)
        return GalleryAlbum.objects.prefetch_related(
            Prefetch("media", queryset=media_qs)
        ).all()

    @action(
        detail=True,
        methods=["post"],
        url_path="media",
        parser_classes=[MultiPartParser, FormParser],
    )
    def upload_media(self, request, album_id=None):
        """Upload one media file to an album (editor/super only).

        Photos of orphans/students must pass guardian_consent=true —
        the field is recorded on the row and surfaced in admin.
        """
        album = self.get_object()
        upload = request.FILES.get("file")
        if upload is None:
            return Response(
                {"detail": "No file uploaded (field: file)."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            kind, safe_name = _validate_upload(upload)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        upload.name = safe_name
        label_bn = request.data.get("label_bn") or safe_name
        label_en = request.data.get("label_en") or safe_name
        media = GalleryMedia.objects.create(
            album=album,
            kind=kind,
            file=upload,
            label_bn=label_bn,
            label_en=label_en,
            duration_label=request.data.get("duration_label", ""),
            guardian_consent=str(request.data.get("guardian_consent", "")).lower()
            in ("true", "1", "yes"),
            tone=request.data.get("tone") or "emerald",
        )
        from .serializers import GalleryMediaSerializer

        return Response(
            GalleryMediaSerializer(media, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )

    @action(
        detail=True,
        methods=["patch", "delete"],
        url_path=r"media/(?P<media_id>[0-9]+)",
    )
    def media_item(self, request, album_id=None, media_id=None):
        """CMS media management: toggle consent/labels, or delete a file."""
        from .serializers import GalleryMediaSerializer

        album = self.get_object()
        media = album.media.filter(pk=media_id).first()
        if media is None:
            raise Http404
        if request.method == "DELETE":
            media.file.delete(save=False)
            media.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        serializer = GalleryMediaSerializer(media, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class GalleryMediaFileView(APIView):
    """Serve gallery media files with guardian_consent & role checks.

    Unconsented files return 404 for anonymous and non-editor callers.
    In production, nginx should NOT serve /media/gallery/ directly —
    proxy this view (or use X-Accel-Redirect to an ``internal`` location).
    """

    permission_classes = [AllowAny]

    def get(self, request, pk: int):
        media = GalleryMedia.objects.filter(pk=pk).first()
        if media is None or not media.file:
            raise Http404
        if not media.guardian_consent and get_role(request.user) not in (
            Role.SUPER_ADMIN,
            Role.CONTENT_EDITOR,
        ):
            raise Http404
        content_type, _ = mimetypes.guess_type(media.file.name)
        return _serve_storage_file(
            media.file,
            request,
            content_type or "application/octet-stream",
            "public, max-age=86400" if media.guardian_consent else "private, no-store",
        )

    head = get


class LeadershipEntryViewSet(viewsets.ModelViewSet):
    queryset = LeadershipEntry.objects.select_related("photo").all()
    serializer_class = LeadershipEntrySerializer
    permission_classes = [ReadOnlyOrEditor]
    search_fields = ["name_bn", "name_en", "role_bn", "role_en"]


class HistoryEntryViewSet(viewsets.ModelViewSet):
    queryset = HistoryEntry.objects.select_related("image").all()
    serializer_class = HistoryEntrySerializer
    permission_classes = [ReadOnlyOrEditor]
    search_fields = ["title_bn", "title_en", "date_label_bn", "date_label_en"]


class PublicTotalsView(APIView):
    """Public fund totals — only when the super admin enabled publish_totals."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        if not get_setting("publish_totals", False):
            return Response({"publishTotals": False, "funds": []})
        from apps.accounts.services import fund_totals

        return Response(
            {
                "publishTotals": True,
                "funds": [
                    {
                        "fund": t["fund"],
                        "income": str(t["income"]),
                        "expense": str(t["expense"]),
                        "balance": str(t["balance"]),
                    }
                    for t in fund_totals()
                ],
            }
        )


class SearchView(APIView):
    """Public site search across pages, articles, institutions, activities, gallery."""

    permission_classes = [AllowAny]
    # Default authenticators stay on so _publicly_visible can honour
    # editor visibility (drafts/scheduled) for signed-in staff.

    def get(self, request):
        q = (request.query_params.get("q") or "").strip()
        if len(q) < 2:
            return Response({"query": q, "results": []})
        results = []

        def add(kind, qs, title_fields, excerpt_fields, url_of, limit=8):
            for obj in qs[:limit]:
                title = {f: getattr(obj, f) for f in title_fields}
                excerpt = {f: getattr(obj, f) for f in excerpt_fields}
                results.append(
                    {
                        "type": kind,
                        "slug": getattr(obj, "slug", None) or getattr(obj, "album_id", "") or getattr(obj, "code", ""),
                        "title": {"bn": title.get("title_bn", ""), "en": title.get("title_en", "")},
                        "excerpt": {"bn": excerpt.get("excerpt_bn", "") or excerpt.get("date_label_bn", ""), "en": excerpt.get("excerpt_en", "") or excerpt.get("date_label_en", "")},
                        "url": url_of(obj),
                    }
                )

        pages_qs = _publicly_visible(Page.objects.all(), request).filter(
            Q(title_bn__icontains=q) | Q(title_en__icontains=q)
            | Q(excerpt_bn__icontains=q) | Q(excerpt_en__icontains=q)
        )
        add("page", pages_qs, ("title_bn", "title_en"), ("excerpt_bn", "excerpt_en"), lambda o: f"/{o.slug}")

        articles_qs = _publicly_visible(
            Article.objects.filter(kind="notice"), request
        ).filter(
            Q(title_bn__icontains=q) | Q(title_en__icontains=q)
            | Q(excerpt_bn__icontains=q) | Q(excerpt_en__icontains=q)
            | Q(body_bn__icontains=q) | Q(body_en__icontains=q)
        )
        add("notice", articles_qs, ("title_bn", "title_en"), ("excerpt_bn", "excerpt_en"), lambda o: f"/notices/{o.slug}")

        blog_qs = _publicly_visible(
            Article.objects.filter(kind="blog"), request
        ).filter(
            Q(title_bn__icontains=q) | Q(title_en__icontains=q)
            | Q(excerpt_bn__icontains=q) | Q(excerpt_en__icontains=q)
        )
        add("blog", blog_qs, ("title_bn", "title_en"), ("excerpt_bn", "excerpt_en"), lambda o: f"/blog/{o.slug}")

        from apps.activities.models import Activity
        from apps.institutions.models import Institution

        inst_qs = Institution.objects.filter(
            Q(name_bn__icontains=q) | Q(name_en__icontains=q)
            | Q(summary_bn__icontains=q) | Q(summary_en__icontains=q)
        )
        add("institution", inst_qs, ("name_bn", "name_en"), ("summary_bn", "summary_en"), lambda o: f"/institutions/{o.slug}")

        act_qs = Activity.objects.filter(status="published").filter(
            Q(title_bn__icontains=q) | Q(title_en__icontains=q)
            | Q(description_bn__icontains=q) | Q(description_en__icontains=q)
        )
        add("activity", act_qs, ("title_bn", "title_en"), ("description_bn", "description_en"), lambda o: "/activities")

        gal_qs = GalleryAlbum.objects.filter(Q(title_bn__icontains=q) | Q(title_en__icontains=q))
        add("gallery", gal_qs, ("title_bn", "title_en"), (), lambda o: "/gallery")

        return Response({"query": q, "results": results})


class ContactMessageViewSet(ActionPermissionMixin, viewsets.ModelViewSet):
    queryset = ContactMessage.objects.all()
    serializer_class = ContactMessageSerializer
    http_method_names = ["get", "post", "patch", "head", "options"]
    filterset_fields = ["status"]
    # Public create only; list/retrieve/review actions require editor/super.
    permission_classes_by_action = {
        "create": [AllowAny],
        "default": [IsEditorOrSuper],
    }

    def get_throttles(self):
        if getattr(self, "action", None) == "create":
            self.throttle_scope = "public_form"
            return [ScopedRateThrottle()]
        return super().get_throttles()

    def perform_create(self, serializer):
        # Anonymous creates must not pre-set status (a pre-read/replied
        # message would hide from the editor inbox).
        serializer.save(status=ContactMessage.Status.NEW)

    def perform_update(self, serializer):
        instance = serializer.save()
        if instance.status == ContactMessage.Status.REPLIED and instance.email:
            from apps.core.notifications import send_notification

            send_notification(
                recipient=instance.email,
                subject="Fandauk Darbar Sharif — your message / আপনার বার্তা",
                body=(
                    "আসসালামু আলাইকুম, আপনার বার্তার উত্তর দরবারের পক্ষ থেকে শীঘ্রই দেওয়া হবে।\n\n"
                    "Thank you for contacting the Darbar. Our team will reply shortly.\n\n"
                    f"Your message: {instance.message[:500]}"
                ),
                kind="contact_replied",
                ref=str(instance.pk),
            )
        return instance

    @action(detail=True, methods=["post"], url_path="mark-read")
    def mark_read(self, request, pk=None):
        msg = self.get_object()
        msg.status = ContactMessage.Status.READ
        msg.save(update_fields=["status"])
        return Response(ContactMessageSerializer(msg).data)


class CompositeView(APIView):
    """Public composite payloads seeded from the frontend content shape.

    Reads stay public/anonymous; writes (CMS editing in /admin/content)
    require an editor/super-admin token and replace the whole setting
    value, whose shape must match the GET payload (dict or list).
    PATCH payloads are contract-checked against
    apps.content.schemas.COMPOSITE_SCHEMAS: known keys must carry the
    declared types, unknown keys are rejected with a 400.
    """

    permission_classes = [AllowAny]
    authentication_classes = []
    setting_key = ""
    default: object = {}

    def get_authenticators(self):
        if self.request.method == "GET":
            return []
        from rest_framework.authentication import SessionAuthentication

        from apps.users.authentication import (
            CookieTokenAuthentication,
            TokenAuthentication,
        )

        return [TokenAuthentication(), CookieTokenAuthentication(), SessionAuthentication()]

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsEditorOrSuper()]

    def get_throttles(self):
        # Public reads are tiny seeded JSON with no auth attached, so
        # they fall into the shared AnonRateThrottle bucket (200/hour
        # per IP). Every SSR page view spends several of those — the
        # bucket empties fast on a shared/dev IP and the CMS/public
        # pages start 429ing. Reads stay unthrottled; editor writes
        # keep the authenticated user throttle.
        if self.request.method == "GET":
            return []
        return super().get_throttles()

    def get(self, request, slug=None):
        value = get_setting(self.setting_key, self.default)
        if slug is not None:
            for item in value if isinstance(value, list) else []:
                if item.get("slug") == slug:
                    return Response(item)
            raise Http404
        return Response(value)

    def patch(self, request, slug=None):
        from apps.core.models import SiteSetting

        expected = type(self.default)
        if not isinstance(request.data, expected):
            return Response(
                {"detail": f"Expected a JSON {expected.__name__} payload."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        bad = _composite_payload_error(request.data)
        if bad is not None:
            message, code = bad
            return Response({"detail": message}, status=code)
        # Per-document contract check: known keys must carry the
        # declared types and unknown keys are rejected — a CMS save can
        # never persist arbitrary garbage (the phantom-chips class).
        from .schemas import validate_document

        errors = validate_document(self.setting_key, request.data)
        if errors:
            return Response(
                {
                    "detail": "Document does not match its contract.",
                    "errors": errors[:20],
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        from .serializers import clean_rich_text_deep

        SiteSetting.objects.update_or_create(
            key=self.setting_key,
            defaults={"value": clean_rich_text_deep(request.data)},
        )
        return Response(get_setting(self.setting_key, self.default))


class AboutView(CompositeView):
    setting_key = "about_content"


class HistoryView(CompositeView):
    setting_key = "history_entries"
    default = []


class ContactInfoView(CompositeView):
    setting_key = "contact_info"
    default = {}


class HomeIntroView(CompositeView):
    setting_key = "home_intro"
    default = {"bn": "", "en": ""}


class HeroView(CompositeView):
    """Home hero section document (badges/title/subtitle/CTAs/stats/
    daily routine/quotes). Shape is owned by the frontend contract
    (HeroContent); the frontend normalizes partial payloads, so the
    empty-DB default is simply {}."""

    setting_key = "hero_content"
    default = {}


class LineageView(CompositeView):
    """Lineage section document (heading/calligraphy/intro/stats/
    shajrah chain). Shape is owned by the frontend contract
    (LineageContent); the frontend normalizes partial payloads and
    falls back to template defaults, so the empty-DB default is {}."""

    setting_key = "lineage_content"
    default = {}


class HistorySectionView(CompositeView):
    """History section document (section heading). Shape is owned by
    the frontend contract (HistorySectionContent); the frontend
    normalizes partial payloads and falls back to template defaults,
    so the empty-DB default is {}."""

    setting_key = "history_section"
    default = {}


class MahfilSectionView(CompositeView):
    """Mahfil section document (section copy: heading, chip and
    button labels). Shape is owned by the frontend contract
    (MahfilSectionContent); the frontend normalizes partial payloads
    and falls back to template defaults, so the empty-DB default
    is {}."""

    setting_key = "mahfil_section"
    default = {}


class DonateSectionView(CompositeView):
    """Donate section document (heading, fund cards with editorial
    goals, payment method chips). Shape is owned by the frontend
    contract (DonateSectionContent); raised figures come from
    public-totals, never from this doc. The frontend normalizes
    partial payloads and falls back to template defaults, so the
    empty-DB default is {}."""

    setting_key = "donate_section"
    default = {}


class SectionHeadingsView(CompositeView):
    """Consolidated section-headings document (institutions strip
    stats, activities/gallery/notices/tools headings). Shape is
    owned by the frontend contract (SectionHeadingsContent); the
    frontend normalizes partial payloads and falls back to the
    template defaults, so the empty-DB default is {}."""

    setting_key = "section_headings"
    default = {}


class MembershipSectionView(CompositeView):
    """Membership section document (heading, intro, duties, quotes,
    chips, free note). Shape is owned by the frontend contract
    (MembershipSectionContent); the frontend normalizes partial
    payloads and falls back to template defaults, so the empty-DB
    default is {}."""

    setting_key = "membership_section"
    default = {}


class ContactSectionView(CompositeView):
    """Contact section document (heading, road/rail/etiquette lists).
    Address/phones/hours live in contact_info, not here. Shape is
    owned by the frontend contract (ContactSectionContent); the
    frontend normalizes partial payloads and falls back to template
    defaults, so the empty-DB default is {}."""

    setting_key = "contact_section"
    default = {}


class GalleryMediaView(CompositeView):
    """Gallery books & audio document (tab labels, books with reading
    excerpts, audio tracks with recording URLs — synth presets stay
    code-side as the no-recording fallback). Shape is owned by the
    frontend contract (GalleryMediaContent); the frontend normalizes
    partial payloads and falls back to template defaults, so the
    empty-DB default is {}."""

    setting_key = "gallery_media"
    default = {}
