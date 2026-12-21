"""Content API: pages/notices/gallery (public read, editor writes),
contact messages (public create, editor review), and composite JSON
endpoints shaped exactly like the frontend content repository."""

import mimetypes
import uuid
from pathlib import Path

from django.db.models import Prefetch
from django.http import FileResponse, Http404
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

    raise ValueError("Only JPEG, PNG, WebP images and MP4 videos are allowed.")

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
    filterset_fields = ["guardian_consent"]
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
        if kind != "image":
            return Response(
                {"detail": "Media library assets must be images."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        upload.name = safe_name
        asset = MediaAsset.objects.create(
            title=request.data.get("title", ""),
            file=upload,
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
        try:
            fh = asset.file.open("rb")
        except FileNotFoundError as exc:
            raise Http404 from exc
        resp = FileResponse(fh, content_type=content_type or "application/octet-stream")
        resp["Cache-Control"] = (
            "public, max-age=86400" if asset.guardian_consent else "private, no-store"
        )
        return resp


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
        try:
            fh = media.file.open("rb")
        except FileNotFoundError as exc:
            raise Http404 from exc
        resp = FileResponse(fh, content_type=content_type or "application/octet-stream")
        resp["Cache-Control"] = (
            "public, max-age=86400" if media.guardian_consent else "private, no-store"
        )
        return resp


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
    authentication_classes = []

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
    """

    permission_classes = [AllowAny]
    authentication_classes = []
    setting_key = ""
    default: object = {}

    def get_authenticators(self):
        if self.request.method == "GET":
            return []
        from rest_framework.authentication import (
            SessionAuthentication,
            TokenAuthentication,
        )

        from apps.users.authentication import CookieTokenAuthentication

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
