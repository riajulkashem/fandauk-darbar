"""Content API: pages/notices/gallery (public read, editor writes),
contact messages (public create, editor review), and composite JSON
endpoints shaped exactly like the frontend content repository."""

from django.http import Http404
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.models import SiteSetting
from apps.users.permissions import ReadOnlyOrEditor

from .models import ContactMessage, GalleryAlbum, Notice, Page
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


class ContactMessageViewSet(viewsets.ModelViewSet):
    queryset = ContactMessage.objects.all()
    serializer_class = ContactMessageSerializer
    http_method_names = ["get", "post", "patch", "head", "options"]
    filterset_fields = ["status"]

    def get_permissions(self):
        if self.request.method == "POST":
            return [AllowAny()]
        return [ReadOnlyOrEditor()]

    @action(detail=True, methods=["post"], url_path="mark-read")
    def mark_read(self, request, pk=None):
        msg = self.get_object()
        msg.status = ContactMessage.Status.READ
        msg.save(update_fields=["status"])
        return Response(ContactMessageSerializer(msg).data)


def _setting(key, default):
    row = SiteSetting.objects.filter(key=key).first()
    return row.value if row and row.value else default


class CompositeView(APIView):
    """Public composite payloads seeded from the frontend content shape."""

    permission_classes = [AllowAny]
    authentication_classes = []
    setting_key = ""
    default: object = {}

    def get(self, request, slug=None):
        value = _setting(self.setting_key, self.default)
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
