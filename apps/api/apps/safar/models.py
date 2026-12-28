"""Safar trips, participants/payments, expenses, registrations."""

from django.db import models

from apps.core.models import AuditedModel, VerifiableModel


class SafarTrip(VerifiableModel):
    class Status(models.TextChoices):
        UPCOMING = "upcoming", "Upcoming"
        PAST = "past", "Past"

    slug = models.SlugField(max_length=80, unique=True)
    destination_bn = models.CharField(max_length=160)
    destination_en = models.CharField(max_length=160)
    date_label_bn = models.CharField(max_length=160, blank=True, default="")
    date_label_en = models.CharField(max_length=160, blank=True, default="")
    route_label_bn = models.TextField(blank=True, default="")
    route_label_en = models.TextField(blank=True, default="")
    cost_label_bn = models.CharField(max_length=200, blank=True, default="")
    cost_label_en = models.CharField(max_length=200, blank=True, default="")
    seats_label_bn = models.CharField(max_length=200, blank=True, default="")
    seats_label_en = models.CharField(max_length=200, blank=True, default="")
    note_bn = models.TextField(blank=True, default="")
    note_en = models.TextField(blank=True, default="")
    # Itinerary steps for the safar modal: list of {d: {bn, en}, t: {bn, en}}
    # (day label + stop description) — mirrors the frontend card shape.
    itinerary = models.JSONField(default=list, blank=True)
    status = models.CharField(max_length=12, choices=Status.choices, db_index=True)
    start_date = models.DateField(null=True, blank=True, db_index=True)
    end_date = models.DateField(null=True, blank=True)
    cost_amount = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    capacity = models.PositiveIntegerField(null=True, blank=True)
    meeting_point_bn = models.CharField(max_length=200, blank=True, default="")
    meeting_point_en = models.CharField(max_length=200, blank=True, default="")
    cover_image = models.ForeignKey(
        "content.MediaAsset",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
    )
    expected_count = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.slug


class SafarParticipant(AuditedModel):
    trip = models.ForeignKey(SafarTrip, on_delete=models.CASCADE, related_name="participants")
    person = models.ForeignKey(
        "users.Person", on_delete=models.CASCADE, related_name="safar_participations"
    )
    due = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    paid = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    class Meta:
        ordering = ["id"]
        unique_together = ("trip", "person")

    @property
    def payment_status(self):
        if self.paid >= self.due and self.due > 0:
            return "paid"
        if self.paid > 0:
            return "partial"
        return "unpaid"


class SafarExpense(AuditedModel):
    trip = models.ForeignKey(SafarTrip, on_delete=models.CASCADE, related_name="expenses")
    label_bn = models.CharField(max_length=200)
    label_en = models.CharField(max_length=200)
    amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    posted = models.BooleanField(default=False)

    class Meta:
        ordering = ["id"]


class SafarRegistration(AuditedModel):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"

    trip = models.ForeignKey(SafarTrip, on_delete=models.CASCADE, related_name="registrations")
    name = models.CharField(max_length=160)
    mobile = models.CharField(max_length=20)
    email = models.EmailField(blank=True, default="")
    party_size = models.PositiveSmallIntegerField(default=0)
    note = models.TextField(blank=True, default="")
    status = models.CharField(
        max_length=12, choices=Status.choices, default=Status.PENDING, db_index=True
    )

    class Meta:
        ordering = ["-created_at", "-id"]
