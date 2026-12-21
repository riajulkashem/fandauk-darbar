"""Yearly activities: village meetings, Darbar activities, recurring."""

from django.db import models

from apps.core.models import AuditedModel


class Activity(AuditedModel):
    class Category(models.TextChoices):
        VILLAGE = "village", "Village meeting"
        DARBAR = "darbar", "Darbar activity"
        RECURRING = "recurring", "Recurring activity"

    code = models.SlugField(max_length=64, unique=True, blank=True, default="")
    category = models.CharField(max_length=12, choices=Category.choices, db_index=True)
    title_bn = models.CharField(max_length=240)
    title_en = models.CharField(max_length=240)
    date_label_bn = models.CharField(max_length=200, blank=True, default="")
    date_label_en = models.CharField(max_length=200, blank=True, default="")
    venue_bn = models.CharField(max_length=200, blank=True, default="")
    venue_en = models.CharField(max_length=200, blank=True, default="")
    recurrence_bn = models.CharField(max_length=120, blank=True, default="")
    recurrence_en = models.CharField(max_length=120, blank=True, default="")
    # Typed fields (Phase 2): date/description/cover/status alongside the
    # legacy *_label strings the public template still renders.
    date = models.DateField(null=True, blank=True, db_index=True)
    description_bn = models.TextField(blank=True, default="")
    description_en = models.TextField(blank=True, default="")
    cover_image = models.ForeignKey(
        "content.MediaAsset",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
    )
    status = models.CharField(
        max_length=12,
        choices=[("draft", "Draft"), ("published", "Published")],
        default="published",
        db_index=True,
    )

    class Meta:
        ordering = ["id"]
