from rest_framework import serializers

from apps.core.serializers import related_slug

from .models import ContactMessage, GalleryAlbum, GalleryMedia, Notice, Page


class PageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Page
        fields = "__all__"


class NoticeSerializer(serializers.ModelSerializer):
    institution_slug = related_slug("institution.slug")

    class Meta:
        model = Notice
        fields = "__all__"


class GalleryMediaSerializer(serializers.ModelSerializer):
    class Meta:
        model = GalleryMedia
        fields = [
            "id", "kind", "label_bn", "label_en", "duration_label",
            "guardian_consent", "tone", "file",
        ]


class GalleryAlbumSerializer(serializers.ModelSerializer):
    media = GalleryMediaSerializer(many=True, read_only=True)

    class Meta:
        model = GalleryAlbum
        fields = ["id", "album_id", "title_bn", "title_en", "year", "category", "media"]


class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = "__all__"
        read_only_fields = ["created_at"]
