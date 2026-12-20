"""Website content: pages, notices, gallery, contact messages."""

from django.db import models


class Page(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PUBLISHED = "published", "Published"

    slug = models.SlugField(max_length=80, unique=True)
    title_bn = models.CharField(max_length=200)
    title_en = models.CharField(max_length=200)
    body_bn = models.TextField(blank=True, default="")
    body_en = models.TextField(blank=True, default="")
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.DRAFT)
    verify = models.BooleanField(default=False)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.slug


class Notice(models.Model):
    class Category(models.TextChoices):
        MAHFIL = "mahfil", "Mahfil"
        MADRASA = "madrasa", "Madrasa"
        MEETING = "meeting", "Meeting"
        GENERAL = "general", "General"

    slug = models.SlugField(max_length=120, unique=True)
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
        related_name="notices",
    )
    attachments = models.JSONField(default=list, blank=True)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["-pinned", "sort_order", "id"]

    def __str__(self):
        return self.slug


class GalleryAlbum(models.Model):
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


class GalleryMedia(models.Model):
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


class ContactMessage(models.Model):
    class Status(models.TextChoices):
        NEW = "new", "New"
        READ = "read", "Read"
        REPLIED = "replied", "Replied"

    name = models.CharField(max_length=160)
    mobile = models.CharField(max_length=20)
    message = models.TextField()
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.NEW, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
