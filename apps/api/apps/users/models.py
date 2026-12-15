"""Users: the single Person profile + login roles (Profile).

One Person record links memberships, donations, safar and messaging
(PRD suggested addition, adopted in data-model.md). ``code`` is a stable
slug shared with the frontend demo dataset (e.g. ``demo-donor``).
"""

from django.conf import settings
from django.db import models


class Person(models.Model):
    code = models.SlugField(max_length=64, unique=True)
    name_bn = models.CharField(max_length=160)
    name_en = models.CharField(max_length=160)
    mobile = models.CharField(max_length=20)
    village_bn = models.CharField(max_length=160, blank=True, default="")
    village_en = models.CharField(max_length=160, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["code"]

    def __str__(self):
        return self.name_en


class Role(models.TextChoices):
    DONOR_MEMBER = "donor_member", "Donor / Member"
    ACCOUNTANT = "accountant", "Accountant"
    CONTENT_EDITOR = "content_editor", "Content editor"
    SUPER_ADMIN = "super_admin", "Super admin"


class Profile(models.Model):
    """Role + person link for a Django auth user (ADR 0002)."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile"
    )
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.DONOR_MEMBER)
    person = models.ForeignKey(
        Person, on_delete=models.SET_NULL, null=True, blank=True, related_name="logins"
    )

    def __str__(self):
        return f"{self.user} ({self.role})"
