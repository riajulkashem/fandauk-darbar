from django.urls import reverse
from rest_framework import serializers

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
    file = serializers.SerializerMethodField()

    class Meta:
        model = GalleryMedia
        fields = [
            "id", "kind", "label_bn", "label_en", "duration_label",
            "guardian_consent", "tone", "file",
        ]

    def get_file(self, obj):
        if not obj.file:
            return None
        path = reverse("gallery-media-file", kwargs={"pk": obj.pk})
        request = self.context.get("request")
        return request.build_absolute_uri(path) if request else path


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
