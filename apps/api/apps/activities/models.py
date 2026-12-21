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

    class Meta:
        ordering = ["id"]
