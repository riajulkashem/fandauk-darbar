"""Content API: pages/notices/gallery (public read, editor writes),
contact messages (public create, editor review), and composite JSON
endpoints shaped exactly like the frontend content repository."""

from django.db.models import Prefetch
from django.http import Http404
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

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
        label_bn = request.data.get("label_bn") or upload.name
        label_en = request.data.get("label_en") or upload.name
        media = GalleryMedia.objects.create(
            album=album,
            kind=request.data.get("kind") or "image",
            file=upload,
            label_bn=label_bn,
            label_en=label_en,
            duration_label=request.data.get("duration_label", ""),
            guardian_consent=str(request.data.get("guardian_consent", "")).lower()
            in ("true", "1", "yes"),
            tone=request.data.get("tone") or "emerald",
        )
        from .serializers import GalleryMediaSerializer

        return Response(GalleryMediaSerializer(media).data, status=status.HTTP_201_CREATED)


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

    @action(detail=True, methods=["post"], url_path="mark-read")
    def mark_read(self, request, pk=None):
        msg = self.get_object()
        msg.status = ContactMessage.Status.READ
        msg.save(update_fields=["status"])
        return Response(ContactMessageSerializer(msg).data)


class CompositeView(APIView):
    """Public composite payloads seeded from the frontend content shape."""

    permission_classes = [AllowAny]
    authentication_classes = []
    setting_key = ""
    default: object = {}

    def get(self, request, slug=None):
        value = get_setting(self.setting_key, self.default)
        if slug is not None:
            for item in value if isinstance(value, list) else []:
                if item.get("slug") == slug:
                    return Response(item)
            raise Http404
        return Response(value)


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
