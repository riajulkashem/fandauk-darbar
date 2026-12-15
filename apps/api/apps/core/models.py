"""Core models: AuditLog (every financial change) and SiteSetting."""

from django.conf import settings
from django.db import models


class AuditLog(models.Model):
    """Immutable record of who changed what (PRD quality requirement)."""

    KIND_FINANCE = "finance"
    KIND_CONTENT = "content"
    KIND_USER = "user"
    KIND_MAHFIL = "mahfil"
    KIND_SETTINGS = "settings"
    KIND_CHOICES = [
        (KIND_FINANCE, "Finance"),
        (KIND_CONTENT, "Content"),
        (KIND_USER, "User"),
        (KIND_MAHFIL, "Mahfil"),
        (KIND_SETTINGS, "Settings"),
    ]

    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="audit_entries",
    )
    kind = models.CharField(max_length=16, choices=KIND_CHOICES, db_index=True)
    action_bn = models.TextField()
    action_en = models.TextField()
    target_bn = models.TextField(blank=True, default="")
    target_en = models.TextField(blank=True, default="")
    before = models.JSONField(null=True, blank=True)
    after = models.JSONField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.kind}: {self.action_en[:60]}"


class SiteSetting(models.Model):
    """Key/value settings edited by the super admin."""

    key = models.CharField(max_length=64, unique=True)
    value = models.JSONField(default=dict)
    description = models.TextField(blank=True, default="")
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.key
