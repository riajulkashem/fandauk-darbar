"""Core models: shared audit base classes, AuditLog, SiteSetting."""

from django.conf import settings
from django.db import models

from .context import get_current_user


class TimestampedModel(models.Model):
    """created_at/updated_at audit timestamps for (almost) every model."""

    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class AuditedModel(TimestampedModel):
    """TimestampedModel plus created_by/updated_by attribution.

    The acting user comes from ``apps.core.context`` (set by
    CurrentUserMiddleware per request); saves outside a request leave
    the by-fields null, and an explicitly assigned created_by is
    respected. ``bulk_create()``/``QuerySet.update()`` bypass save(),
    so they do not populate the by-fields.
    """

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
    )
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
    )

    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        user = get_current_user()
        if self._state.adding and user is not None and self.created_by_id is None:
            self.created_by = user
        update_fields = kwargs.get("update_fields")
        if update_fields:
            # auto_now only fires for fields listed in update_fields.
            update_fields = set(update_fields)
            update_fields.add("updated_at")
            if user is not None:
                self.updated_by = user
                update_fields.add("updated_by")
            kwargs["update_fields"] = update_fields
        elif user is not None:
            self.updated_by = user
        super().save(*args, **kwargs)


class VerifiableModel(AuditedModel):
    """AuditedModel with the shared ``verify`` content-check flag."""

    verify = models.BooleanField(default=False)

    class Meta:
        abstract = True


class ImmutableAuditQuerySet(models.QuerySet):
    """Blocks bulk update/delete on AuditLog rows."""

    def update(self, **kwargs):
        raise ValueError("AuditLog entries are immutable and cannot be updated.")

    def delete(self):
        raise ValueError("AuditLog entries are immutable and cannot be deleted.")


class AuditLog(models.Model):
    """Immutable record of who changed what (PRD quality requirement)."""

    objects = ImmutableAuditQuerySet.as_manager()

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
        ordering = ["-created_at", "-id"]

    def save(self, *args, **kwargs):
        if not self._state.adding:
            raise ValueError("AuditLog entries are immutable and cannot be updated.")
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise ValueError("AuditLog entries are immutable and cannot be deleted.")

    def __str__(self):
        return f"{self.kind}: {self.action_en[:60]}"


class SiteSetting(AuditedModel):
    """Key/value settings edited by the super admin."""

    key = models.CharField(max_length=64, unique=True)
    value = models.JSONField(default=dict)
    description = models.TextField(blank=True, default="")

    def __str__(self):
        return self.key


class EmailNotification(models.Model):
    """Log of every transactional email attempted by the notification
    service (status-change emails); failures are recorded, never raised."""

    recipient = models.EmailField(db_index=True)
    subject = models.CharField(max_length=240)
    kind = models.CharField(max_length=32, db_index=True)
    ref = models.CharField(max_length=120, blank=True, default="")
    status = models.CharField(
        max_length=12,
        choices=[("sent", "Sent"), ("failed", "Failed"), ("skipped", "Skipped")],
        default="sent",
        db_index=True,
    )
    error = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at", "-id"]

    def __str__(self):
        return f"{self.kind} -> {self.recipient} [{self.status}]"
