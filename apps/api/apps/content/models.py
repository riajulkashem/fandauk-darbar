"""Website content: media library, pages, articles, gallery, contact messages.

Editorial foundation (Phase 1): a shared MediaAsset library backs cover
images and rich-text inline images everywhere; Article unifies notices
and blog/news posts (the old Notice model, same table/rows); Page and
Article share cover/excerpt/author/publish-window/SEO fields.
"""

from django.conf import settings
from django.db import models

from apps.core.models import AuditedModel, VerifiableModel


class MediaAsset(AuditedModel):
    """Reusable uploaded media (images; audio for the bayan player).

    ``guardian_consent`` follows the gallery convention: an asset is
    cleared for public serving only when it is True (photos depicting
    orphans/students require it; editors set it for cleared assets and
    the public file view 404s otherwise, exactly like GalleryMedia).
    """

    class Kind(models.TextChoices):
        IMAGE = "image", "Image"
        AUDIO = "audio", "Audio"

    title = models.CharField(max_length=200, blank=True, default="")
    file = models.FileField(upload_to="media-library/%Y/%m/", blank=True, default="")
    kind = models.CharField(
        max_length=8,
        choices=Kind.choices,
        default=Kind.IMAGE,
        db_index=True,
    )
    alt_bn = models.CharField(max_length=200, blank=True, default="")
    alt_en = models.CharField(max_length=200, blank=True, default="")
    caption_bn = models.CharField(max_length=240, blank=True, default="")
    caption_en = models.CharField(max_length=240, blank=True, default="")
    credit = models.CharField(max_length=200, blank=True, default="")
    guardian_consent = models.BooleanField(default=False, db_index=True)
    width = models.PositiveIntegerField(null=True, blank=True)
    height = models.PositiveIntegerField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at", "-id"]

    def save(self, *args, **kwargs):
        if self.file and (self.width is None or self.height is None):
            try:
                from PIL import Image

                with Image.open(self.file) as img:
                    self.width, self.height = img.size
            except Exception:  # noqa: BLE001, S110 — dimensions are best-effort metadata
                pass
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title or f"media-asset-{self.pk}"


class Tag(AuditedModel):
    slug = models.SlugField(max_length=64, unique=True)
    name_bn = models.CharField(max_length=120, blank=True, default="")
    name_en = models.CharField(max_length=120, blank=True, default="")

    class Meta:
        ordering = ["name_en", "slug"]

    def __str__(self):
        return self.slug


class EditorialFields(models.Model):
    """Shared cover/excerpt/author/publish-window/SEO fields."""

    cover_image = models.ForeignKey(
        MediaAsset,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
    )
    excerpt_bn = models.TextField(blank=True, default="")
    excerpt_en = models.TextField(blank=True, default="")
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
    )
    published_at = models.DateTimeField(null=True, blank=True, db_index=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    seo_title_bn = models.CharField(max_length=200, blank=True, default="")
    seo_title_en = models.CharField(max_length=200, blank=True, default="")
    seo_description_bn = models.CharField(max_length=320, blank=True, default="")
    seo_description_en = models.CharField(max_length=320, blank=True, default="")
    seo_image = models.ForeignKey(
        MediaAsset,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
    )

    class Meta:
        abstract = True


class PublishStatus(models.TextChoices):
    DRAFT = "draft", "Draft"
    PUBLISHED = "published", "Published"
    SCHEDULED = "scheduled", "Scheduled"
    ARCHIVED = "archived", "Archived"


class Page(EditorialFields, VerifiableModel):
    Status = PublishStatus

    class Template(models.TextChoices):
        STANDARD = "standard", "Standard"
        LANDING = "landing", "Landing"
        MINIMAL = "minimal", "Minimal"

    slug = models.SlugField(max_length=80, unique=True)
    title_bn = models.CharField(max_length=200)
    title_en = models.CharField(max_length=200)
    body_bn = models.TextField(blank=True, default="")
    body_en = models.TextField(blank=True, default="")
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.DRAFT)
    template = models.CharField(max_length=16, choices=Template.choices, default=Template.STANDARD)
    parent = models.ForeignKey(
        "self",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="children",
    )
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return self.slug


class Article(EditorialFields, AuditedModel):
    """A notice, news item or blog post (former Notice model)."""

    class Kind(models.TextChoices):
        NOTICE = "notice", "Notice"
        NEWS = "news", "News"
        BLOG = "blog", "Blog post"

    Status = PublishStatus

    class Category(models.TextChoices):
        MAHFIL = "mahfil", "Mahfil"
        MADRASA = "madrasa", "Madrasa"
        MEETING = "meeting", "Meeting"
        NEWS = "news", "News"
        GENERAL = "general", "General"

    slug = models.SlugField(max_length=120, unique=True)
    kind = models.CharField(
        max_length=12, choices=Kind.choices, default=Kind.NOTICE, db_index=True
    )
    status = models.CharField(
        max_length=12, choices=Status.choices, default=Status.DRAFT, db_index=True
    )
    category = models.CharField(max_length=16, choices=Category.choices, db_index=True)
    title_bn = models.CharField(max_length=240)
    title_en = models.CharField(max_length=240)
    body_bn = models.TextField()
    body_en = models.TextField()
    date_label_bn = models.CharField(max_length=80)
    date_label_en = models.CharField(max_length=80)
    date = models.DateField(null=True, blank=True, db_index=True)
    pinned = models.BooleanField(default=False)
    institution = models.ForeignKey(
        "institutions.Institution",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="articles",
    )
    attachments = models.JSONField(default=list, blank=True)
    tags = models.ManyToManyField(Tag, blank=True, related_name="articles")
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["-pinned", "sort_order", "id"]

    def __str__(self):
        return self.slug


# Backward-compatible alias: existing rows/imports used the Notice name.
Notice = Article


class GalleryAlbum(AuditedModel):
    class Category(models.TextChoices):
        MAHFIL = "mahfil", "Mahfil"
        SAFAR = "safar", "Safar"
        INSTITUTION = "institution", "Institution"
        OTHER = "other", "Other"

    album_id = models.SlugField(max_length=120, unique=True)
    title_bn = models.CharField(max_length=200)
    title_en = models.CharField(max_length=200)
    year = models.CharField(max_length=8)
    category = models.CharField(max_length=16, choices=Category.choices, db_index=True)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.album_id


class GalleryMedia(AuditedModel):
    album = models.ForeignKey(GalleryAlbum, on_delete=models.CASCADE, related_name="media")
    file = models.FileField(upload_to="gallery/%Y/%m/", blank=True, default="")
    kind = models.CharField(max_length=8, choices=[("image", "Image"), ("video", "Video")])
    label_bn = models.CharField(max_length=200)
    label_en = models.CharField(max_length=200)
    duration_label = models.CharField(max_length=16, blank=True, default="")
    guardian_consent = models.BooleanField(default=False)
    tone = models.CharField(max_length=16, default="emerald")

    class Meta:
        ordering = ["id"]


class ContactMessage(AuditedModel):
    class Status(models.TextChoices):
        NEW = "new", "New"
        READ = "read", "Read"
        REPLIED = "replied", "Replied"

    name = models.CharField(max_length=160)
    mobile = models.CharField(max_length=20)
    email = models.EmailField(blank=True, default="")
    subject = models.CharField(max_length=200, blank=True, default="")
    message = models.TextField()
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.NEW, db_index=True)

    class Meta:
        ordering = ["-created_at", "-id"]


class LeadershipEntry(AuditedModel):
    """About-page leadership card (typed replacement for the About JSON blob)."""

    person = models.ForeignKey(
        "users.Person",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="leadership_entries",
    )
    name_bn = models.CharField(max_length=200)
    name_en = models.CharField(max_length=200)
    role_bn = models.CharField(max_length=200, blank=True, default="")
    role_en = models.CharField(max_length=200, blank=True, default="")
    era_bn = models.CharField(max_length=120, blank=True, default="")
    era_en = models.CharField(max_length=120, blank=True, default="")
    photo = models.ForeignKey(
        MediaAsset, on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    bio_bn = models.TextField(blank=True, default="")
    bio_en = models.TextField(blank=True, default="")
    quote_bn = models.TextField(blank=True, default="")
    quote_en = models.TextField(blank=True, default="")
    verify = models.BooleanField(default=False)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return self.name_en or self.name_bn


class HistoryEntry(AuditedModel):
    """Typed history timeline entry (replacement for composite JSON)."""

    date_label_bn = models.CharField(max_length=120)
    date_label_en = models.CharField(max_length=120)
    title_bn = models.CharField(max_length=240)
    title_en = models.CharField(max_length=240)
    body_bn = models.TextField(blank=True, default="")
    body_en = models.TextField(blank=True, default="")
    image = models.ForeignKey(
        MediaAsset, on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    verify = models.BooleanField(default=False)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return self.date_label_en or self.date_label_bn


class ContentRevision(AuditedModel):
    """Snapshot of a Page/Article before an editor update (rollback source)."""

    content_type = models.CharField(max_length=32, db_index=True)
    object_slug = models.CharField(max_length=120, db_index=True)
    object_id = models.PositiveIntegerField(db_index=True)
    snapshot = models.JSONField(default=dict)
    editor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
    )

    class Meta:
        ordering = ["-created_at", "-id"]

    def __str__(self):
        return f"{self.content_type}:{self.object_slug}@{self.created_at}"
