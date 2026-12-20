"""Members & committees: complex projects, memberships, committees, applications."""

from django.db import models


class ComplexProject(models.Model):
    code = models.SlugField(max_length=64, unique=True)
    name_bn = models.CharField(max_length=200)
    name_en = models.CharField(max_length=200)
    verify = models.BooleanField(default=False)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.code


class Membership(models.Model):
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
    status = models.CharField(max_length=12, default="active")

    class Meta:
        ordering = ["person_id", "id"]


class Committee(models.Model):
    code = models.SlugField(max_length=64, unique=True)
    name_bn = models.CharField(max_length=200)
    name_en = models.CharField(max_length=200)
    term_bn = models.CharField(max_length=120, blank=True, default="")
    term_en = models.CharField(max_length=120, blank=True, default="")

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.code


class CommitteeMembership(models.Model):
    committee = models.ForeignKey(Committee, on_delete=models.CASCADE, related_name="members")
    person = models.ForeignKey(
        "users.Person", on_delete=models.CASCADE, related_name="committee_roles"
    )
    role_bn = models.CharField(max_length=120)
    role_en = models.CharField(max_length=120)

    class Meta:
        ordering = ["id"]


class MembershipApplication(models.Model):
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
    village = models.CharField(max_length=160, blank=True, default="")
    note = models.TextField(blank=True, default="")
    consent = models.BooleanField(default=False)
    status = models.CharField(
        max_length=12, choices=Status.choices, default=Status.PENDING, db_index=True
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
