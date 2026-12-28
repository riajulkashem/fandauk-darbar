import bleach
from django.conf import settings
from django.urls import reverse
from rest_framework import serializers

from apps.core.serializers import AuditedModelSerializer, related_slug
from apps.users.permissions import get_role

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

# Rich-text bodies (CMS editor) store a safe HTML subset. Editors can
# only write these fields, but sanitize anyway (defense in depth):
# public pages render the HTML, so scripts/handlers must never persist.
# Images/tables are allowed for editorial bodies; `img src` protocols
# stay http/https (relative media URLs also pass bleach untouched).
RICH_TEXT_TAGS = [
    "p", "br", "hr", "strong", "b", "em", "i", "u", "s",
    "h2", "h3", "ul", "ol", "li", "blockquote", "a",
    "img", "figure", "figcaption",
    "table", "thead", "tbody", "tfoot", "tr", "th", "td",
]
RICH_TEXT_ATTRIBUTES = {
    "a": ["href", "title", "target", "rel"],
    "img": ["src", "alt", "title", "width", "height", "loading"],
    "th": ["colspan", "rowspan"],
    "td": ["colspan", "rowspan"],
}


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


def media_file_url(asset, serializer, url_name):
    """Absolute gated file URL for a MediaAsset, or None when not public.

    Mirrors GalleryMedia: unconsented assets are editor-only; everyone
    else (including anonymous SSR) gets None instead of a URL.
    """
    if asset is None or not asset.file:
        return None
    request = serializer.context.get("request")
    role = get_role(getattr(request, "user", None)) if request else None
    if not asset.guardian_consent and role not in ("super_admin", "content_editor"):
        return None
    path = reverse(url_name, kwargs={"pk": asset.pk})
    # Use the configured public API origin, not the request Host: SSR
    # fetches arrive over an internal address (e.g. http://api:8000 in
    # Docker), and building URLs from that Host leaks an unreachable
    # origin into the browser. API_PUBLIC_URL is the canonical public base.
    base = (getattr(settings, "API_PUBLIC_URL", "") or "").rstrip("/")
    if base:
        return f"{base}{path}"
    return request.build_absolute_uri(path) if request else path


def author_display_name(author):
    if author is None:
        return ""
    profile = getattr(author, "profile", None)
    person = getattr(profile, "person", None) if profile else None
    if person is not None:
        return person.name_en or person.name_bn
    return getattr(author, "email", "") or ""


class MediaAssetSerializer(AuditedModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = MediaAsset
        fields = [
            "id", "kind", "title", "file_url",
            "alt_bn", "alt_en", "caption_bn", "caption_en", "credit",
            "guardian_consent", "width", "height", "created_at",
        ]
        read_only_fields = ["width", "height", "created_at"]

    def get_file_url(self, obj):
        return media_file_url(obj, self, "media-asset-file")


class TagSerializer(AuditedModelSerializer):
    class Meta:
        model = Tag
        fields = ["id", "slug", "name_bn", "name_en"]


class _EditorialSerializerMixin:
    # Plain mixin (methods only); concrete serializers declare the
    # SerializerMethodFields explicitly so DRF collects them.

    def get_author_name(self, obj):
        return author_display_name(obj.author)

    def get_cover_url(self, obj):
        return media_file_url(obj.cover_image, self, "media-asset-file")

    def get_seo_image_url(self, obj):
        asset = obj.seo_image or obj.cover_image
        return media_file_url(asset, self, "media-asset-file")

    def validate_body_bn(self, value):
        return clean_rich_text(value)

    def validate_body_en(self, value):
        return clean_rich_text(value)


_PAGE_FIELDS = [
    "id", "slug", "status", "template", "parent", "sort_order",
    "title_bn", "title_en", "body_bn", "body_en",
    "excerpt_bn", "excerpt_en",
    "cover_image", "cover_url", "author", "author_name",
    "published_at", "expires_at",
    "seo_title_bn", "seo_title_en",
    "seo_description_bn", "seo_description_en",
    "seo_image", "seo_image_url",
    "verify", "created_at", "updated_at",
]


class PageSerializer(_EditorialSerializerMixin, AuditedModelSerializer):
    author_name = serializers.SerializerMethodField()
    cover_url = serializers.SerializerMethodField()
    seo_image_url = serializers.SerializerMethodField()

    class Meta:
        model = Page
        fields = _PAGE_FIELDS
        read_only_fields = ["author"]


_ARTICLE_FIELDS = [
    "id", "slug", "kind", "status", "category",
    "title_bn", "title_en", "body_bn", "body_en",
    "excerpt_bn", "excerpt_en",
    "date_label_bn", "date_label_en", "date",
    "pinned", "institution", "attachments", "sort_order",
    "cover_image", "cover_url", "author", "author_name",
    "published_at", "expires_at",
    "seo_title_bn", "seo_title_en",
    "seo_description_bn", "seo_description_en",
    "seo_image", "seo_image_url",
    "tags", "tag_slugs",
    "created_at", "updated_at",
]


class ArticleSerializer(_EditorialSerializerMixin, AuditedModelSerializer):
    author_name = serializers.SerializerMethodField()
    cover_url = serializers.SerializerMethodField()
    seo_image_url = serializers.SerializerMethodField()
    institution_slug = related_slug("institution.slug")
    tags = TagSerializer(many=True, read_only=True)
    tag_slugs = serializers.ListField(
        child=serializers.SlugField(max_length=64),
        write_only=True,
        required=False,
        default=list,
    )

    class Meta:
        model = Article
        fields = [*_ARTICLE_FIELDS, "institution_slug"]
        read_only_fields = ["author"]

    def _apply_tags(self, article, tag_slugs):
        tags = []
        for slug in tag_slugs or []:
            tag, _ = Tag.objects.get_or_create(
                slug=slug,
                defaults={"name_bn": slug, "name_en": slug},
            )
            tags.append(tag)
        article.tags.set(tags)
        return article

    def create(self, validated_data):
        tag_slugs = validated_data.pop("tag_slugs", [])
        article = super().create(validated_data)
        return self._apply_tags(article, tag_slugs)

    def update(self, instance, validated_data):
        if "tag_slugs" in validated_data:
            tag_slugs = validated_data.pop("tag_slugs")
            instance = super().update(instance, validated_data)
            return self._apply_tags(instance, tag_slugs)
        validated_data.pop("tag_slugs", None)
        return super().update(instance, validated_data)


# Backward-compatible name for the notices API/editor.
NoticeSerializer = ArticleSerializer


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
        # Public API origin, not the (possibly internal Docker) Host.
        base = (getattr(settings, "API_PUBLIC_URL", "") or "").rstrip("/")
        if base:
            return f"{base}{path}"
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
        # status stays writable for staff review PATCHes; the public
        # create path forces it to "new" in the viewset (perform_create).
        read_only_fields = ["created_at"]


class LeadershipEntrySerializer(AuditedModelSerializer):
    photo_url = serializers.SerializerMethodField()

    class Meta:
        model = LeadershipEntry
        fields = [
            "id", "person", "name_bn", "name_en", "role_bn", "role_en",
            "era_bn", "era_en",
            "photo", "photo_url", "bio_bn", "bio_en", "quote_bn", "quote_en",
            "verify", "sort_order",
        ]

    def get_photo_url(self, obj):
        return media_file_url(obj.photo, self, "media-asset-file")


class HistoryEntrySerializer(AuditedModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = HistoryEntry
        fields = [
            "id", "date_label_bn", "date_label_en",
            "title_bn", "title_en", "body_bn", "body_en",
            "image", "image_url", "verify", "sort_order",
        ]

    def get_image_url(self, obj):
        return media_file_url(obj.image, self, "media-asset-file")

    # Drawer editors write TipTap HTML; sanitize like page bodies.
    def validate_body_bn(self, value):
        return clean_rich_text(value)

    def validate_body_en(self, value):
        return clean_rich_text(value)


class ContentRevisionSerializer(AuditedModelSerializer):
    class Meta:
        model = ContentRevision
        fields = ["id", "content_type", "object_slug", "object_id", "snapshot", "editor", "created_at"]
        read_only_fields = ["editor"]
