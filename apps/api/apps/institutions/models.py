"""Institutions: Hafizi Madrasa, Alia Madrasa, others.

Phase 1: profile content; income/expenses post to the main ledger
(source_type=institution, source_ref=slug). Phase 2 Hifz student /
memorization / certification models are intentionally absent (PRD).
"""

from django.db import models

from apps.core.models import AuditedModel


class Institution(AuditedModel):
    slug = models.SlugField(max_length=80, unique=True)
    name_bn = models.CharField(max_length=200)
    name_en = models.CharField(max_length=200)
    summary_bn = models.TextField(blank=True, default="")
    summary_en = models.TextField(blank=True, default="")
    # List of {bn, en} paragraphs (mirrors the frontend content shape).
    details = models.JSONField(default=list, blank=True)
    history_line_bn = models.CharField(max_length=240, blank=True, default="")
    history_line_en = models.CharField(max_length=240, blank=True, default="")
    # List of {bn, en} class/section labels.
    classes_list = models.JSONField(default=list, blank=True)
    classes_verify = models.BooleanField(default=False)
    contact_note_bn = models.TextField(blank=True, default="")
    contact_note_en = models.TextField(blank=True, default="")
    students_label_bn = models.CharField(max_length=160, blank=True, default="")
    students_label_en = models.CharField(max_length=160, blank=True, default="")
    cover_image = models.ForeignKey(
        "content.MediaAsset",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
    )
    logo_image = models.ForeignKey(
        "content.MediaAsset",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
    )
    address_bn = models.TextField(blank=True, default="")
    address_en = models.TextField(blank=True, default="")
    contact_phone = models.CharField(max_length=32, blank=True, default="")
    contact_email = models.EmailField(blank=True, default="")
    established_year = models.PositiveSmallIntegerField(null=True, blank=True)
    students_count = models.PositiveIntegerField(null=True, blank=True)
    map_query = models.CharField(max_length=200, blank=True, default="")

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.slug
