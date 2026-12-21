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
from rest_framework.parsers import FormParser, MultiPartParser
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

from apps.core.services import get_setting
from apps.core.viewsets import ActionPermissionMixin
from apps.users.models import Role
from apps.users.permissions import IsEditorOrSuper, ReadOnlyOrEditor, get_role

from .models import ContactMessage, GalleryAlbum, GalleryMedia, Notice, Page
from .serializers import (
    ContactMessageSerializer,
    GalleryAlbumSerializer,
    NoticeSerializer,
    PageSerializer,
)


class PageViewSet(viewsets.ModelViewSet):
    queryset = Page.objects.all()
    serializer_class = PageSerializer
    permission_classes = [ReadOnlyOrEditor]
    lookup_field = "slug"
    filterset_fields = ["status"]


class NoticeViewSet(viewsets.ModelViewSet):
    queryset = Notice.objects.select_related("institution").all()
    serializer_class = NoticeSerializer
    permission_classes = [ReadOnlyOrEditor]
    lookup_field = "slug"
    filterset_fields = ["category", "institution__slug"]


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
