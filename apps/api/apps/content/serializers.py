import bleach
from django.urls import reverse
from rest_framework import serializers

from apps.core.serializers import AuditedModelSerializer, related_slug

from .models import ContactMessage, GalleryAlbum, GalleryMedia, Notice, Page

# Rich-text bodies (CMS editor) store a safe HTML subset. Editors can
# only write these fields, but sanitize anyway (defense in depth):
# public pages render the HTML, so scripts/handlers must never persist.
RICH_TEXT_TAGS = [
    "p", "br", "strong", "b", "em", "i", "u", "s",
    "h2", "h3", "ul", "ol", "li", "blockquote", "a",
]
RICH_TEXT_ATTRIBUTES = {"a": ["href", "title"]}


def clean_rich_text(value):
    """Strip tags/attributes outside the editor's subset; keep text."""
    if not isinstance(value, str):
        return value
    return bleach.clean(
        value,
        tags=RICH_TEXT_TAGS,
        attributes=RICH_TEXT_ATTRIBUTES,
        protocols=["http", "https", "mailto", "tel"],
        strip=True,
    )


def clean_rich_text_deep(payload, _in_body=False):
    """Recursively clean strings under any body/body_* key (composite JSON)."""
    if isinstance(payload, dict):
        return {
            k: clean_rich_text_deep(v, _in_body or k.startswith("body"))
            for k, v in payload.items()
        }
    if isinstance(payload, list):
        return [clean_rich_text_deep(item, _in_body) for item in payload]
    if isinstance(payload, str) and _in_body:
        return clean_rich_text(payload)
    return payload


class PageSerializer(AuditedModelSerializer):
    class Meta:
        model = Page
        fields = "__all__"

    def validate_body_bn(self, value):
        return clean_rich_text(value)

    def validate_body_en(self, value):
        return clean_rich_text(value)


class NoticeSerializer(AuditedModelSerializer):
    institution_slug = related_slug("institution.slug")

    class Meta:
        model = Notice
        fields = "__all__"

    def validate_body_bn(self, value):
        return clean_rich_text(value)

    def validate_body_en(self, value):
        return clean_rich_text(value)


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
