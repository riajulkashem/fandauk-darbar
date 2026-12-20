
from apps.core.serializers import AuditedModelSerializer, related_slug

from .models import ContactMessage, GalleryAlbum, GalleryMedia, Notice, Page


class PageSerializer(AuditedModelSerializer):
    class Meta:
        model = Page
        fields = "__all__"


class NoticeSerializer(AuditedModelSerializer):
    institution_slug = related_slug("institution.slug")

    class Meta:
        model = Notice
        fields = "__all__"


class GalleryMediaSerializer(AuditedModelSerializer):
    class Meta:
        model = GalleryMedia
        fields = [
            "id", "kind", "label_bn", "label_en", "duration_label",
            "guardian_consent", "tone", "file",
        ]


class GalleryAlbumSerializer(AuditedModelSerializer):
    media = GalleryMediaSerializer(many=True, read_only=True)

    class Meta:
        model = GalleryAlbum
        fields = ["id", "album_id", "title_bn", "title_en", "year", "category", "media"]


class ContactMessageSerializer(AuditedModelSerializer):
    class Meta:
        model = ContactMessage
        fields = "__all__"
        read_only_fields = ["created_at"]
