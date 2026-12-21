"""Members & committees: complex projects, memberships, committees, applications."""

from django.db import models

from apps.core.models import AuditedModel, VerifiableModel


class ComplexProject(VerifiableModel):
    code = models.SlugField(max_length=64, unique=True)
    name_bn = models.CharField(max_length=200)
    name_en = models.CharField(max_length=200)
    description_bn = models.TextField(blank=True, default="")
    description_en = models.TextField(blank=True, default="")
    cover_image = models.ForeignKey(
        "content.MediaAsset",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
    )
    goal_amount = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True)
    deadline = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.code


class CommitteeType(AuditedModel):
    """Custom committee types created as needed (PRD members section)."""

    slug = models.SlugField(max_length=64, unique=True)
    name_bn = models.CharField(max_length=200)
    name_en = models.CharField(max_length=200)
    description_bn = models.TextField(blank=True, default="")
    description_en = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["name_en", "slug"]

    def __str__(self):
        return self.slug


class Membership(AuditedModel):
    class Kind(models.TextChoices):
        LIFETIME = "lifetime", "Lifetime donor member"
        DONOR = "donor", "Donor member"
        COMPLEX = "complex", "Complex member"

    person = models.ForeignKey("users.Person", on_delete=models.CASCADE, related_name="memberships")
    kind = models.CharField(max_length=12, choices=Kind.choices, db_index=True)
    project = models.ForeignKey(
        ComplexProject, on_delete=models.SET_NULL, null=True, blank=True, related_name="memberships"
    )
    since_bn = models.CharField(max_length=80, blank=True, default="")
    since_en = models.CharField(max_length=80, blank=True, default="")
    since_year = models.PositiveSmallIntegerField(null=True, blank=True)
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    fee_amount = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)

    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        INACTIVE = "inactive", "Inactive"
        SUSPENDED = "suspended", "Suspended"
        EXPIRED = "expired", "Expired"

    status = models.CharField(max_length=12, choices=Status.choices, default=Status.ACTIVE)

    class Meta:
        ordering = ["person_id", "id"]


class Committee(AuditedModel):
    code = models.SlugField(max_length=64, unique=True)
    type = models.ForeignKey(
        CommitteeType,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="committees",
    )
    name_bn = models.CharField(max_length=200)
    name_en = models.CharField(max_length=200)
    term_bn = models.CharField(max_length=120, blank=True, default="")
    term_en = models.CharField(max_length=120, blank=True, default="")

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.code


class CommitteeMembership(AuditedModel):
    committee = models.ForeignKey(Committee, on_delete=models.CASCADE, related_name="members")
    person = models.ForeignKey(
        "users.Person", on_delete=models.CASCADE, related_name="committee_roles"
    )
    role_bn = models.CharField(max_length=120)
    role_en = models.CharField(max_length=120)

    class Meta:
        ordering = ["id"]


class MembershipApplication(AuditedModel):
    class Type(models.TextChoices):
        LIFETIME = "lifetime", "Lifetime donor member"
        COMPLEX = "complex", "Complex member"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"

    type = models.CharField(max_length=12, choices=Type.choices, db_index=True)
    projects = models.ManyToManyField(ComplexProject, blank=True, related_name="applications")
    name = models.CharField(max_length=160)
    mobile = models.CharField(max_length=20)
    email = models.EmailField(blank=True, default="")
    village = models.CharField(max_length=160, blank=True, default="")
    note = models.TextField(blank=True, default="")
    consent = models.BooleanField(default=False)
    status = models.CharField(
        max_length=12, choices=Status.choices, default=Status.PENDING, db_index=True
    )

    class Meta:
        ordering = ["-created_at", "-id"]
