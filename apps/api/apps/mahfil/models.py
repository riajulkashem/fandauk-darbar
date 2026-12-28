"""Mahfil calendar: schedules, open slots, booking requests."""

from django.db import models

from apps.core.models import AuditedModel, VerifiableModel


class Mahfil(VerifiableModel):
    class Type(models.TextChoices):
        ANNUAL = "annual", "Annual"
        MONTHLY = "monthly", "Monthly"
        WEEKLY = "weekly", "Weekly"
        OTHER = "other", "Other"

    class Status(models.TextChoices):
        OPEN = "open", "Open"
        REQUESTED = "requested", "Requested"
        BOOKED = "booked", "Booked"
        COMPLETED = "completed", "Completed"

    code = models.SlugField(max_length=64, unique=True)
    title_bn = models.CharField(max_length=240)
    title_en = models.CharField(max_length=240)
    type = models.CharField(max_length=12, choices=Type.choices, db_index=True)
    district_code = models.SlugField(max_length=48)
    district_bn = models.CharField(max_length=80)
    district_en = models.CharField(max_length=80)
    date = models.DateField(db_index=True)
    venue_bn = models.CharField(max_length=200)
    venue_en = models.CharField(max_length=200)
    time_label = models.CharField(max_length=80, blank=True, default="")
    desc_bn = models.TextField(blank=True, default="")
    desc_en = models.TextField(blank=True, default="")
    status = models.CharField(max_length=12, choices=Status.choices, db_index=True)

    class Meta:
        ordering = ["date", "id"]

    def __str__(self):
        return self.code


class MahfilSlot(AuditedModel):
    mahfil = models.OneToOneField(Mahfil, on_delete=models.CASCADE, related_name="slot")
    code = models.SlugField(max_length=64, unique=True)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.code


class BookingRequest(AuditedModel):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        CONFIRMED = "confirmed", "Confirmed"
        REJECTED = "rejected", "Rejected"

    code = models.SlugField(max_length=64, unique=True, blank=True, default="")
    mahfil = models.ForeignKey(
        Mahfil, on_delete=models.SET_NULL, null=True, blank=True, related_name="bookings"
    )
    slot = models.ForeignKey(
        MahfilSlot, on_delete=models.SET_NULL, null=True, blank=True, related_name="bookings"
    )
    name = models.CharField(max_length=160)
    mobile = models.CharField(max_length=20, blank=True, default="")
    village_bn = models.CharField(max_length=160, blank=True, default="")
    village_en = models.CharField(max_length=160, blank=True, default="")
    union_name = models.CharField(max_length=120, blank=True, default="")
    upazila = models.CharField(max_length=120, blank=True, default="")
    district = models.CharField(max_length=120, blank=True, default="")
    preferred_date = models.CharField(max_length=40, blank=True, default="")
    alternate_date = models.CharField(max_length=40, blank=True, default="")
    event_type_bn = models.CharField(max_length=160, blank=True, default="")
    event_type_en = models.CharField(max_length=160, blank=True, default="")
    expected_attendance = models.CharField(max_length=40, blank=True, default="")
    note = models.TextField(blank=True, default="")
    status = models.CharField(
        max_length=12, choices=Status.choices, default=Status.PENDING, db_index=True
    )

    class Meta:
        ordering = ["-created_at", "-id"]
