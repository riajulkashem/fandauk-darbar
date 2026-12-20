"""Safar trips, participants/payments, expenses, registrations."""

from django.db import models


class SafarTrip(models.Model):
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
    status = models.CharField(max_length=12, choices=Status.choices, db_index=True)
    verify = models.BooleanField(default=False)
    expected_count = models.PositiveIntegerField(default=0)
    registered_count = models.PositiveIntegerField(default=0)
    collected = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.slug


class SafarParticipant(models.Model):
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


class SafarExpense(models.Model):
    trip = models.ForeignKey(SafarTrip, on_delete=models.CASCADE, related_name="expenses")
    label_bn = models.CharField(max_length=200)
    label_en = models.CharField(max_length=200)
    amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    posted = models.BooleanField(default=False)

    class Meta:
        ordering = ["id"]


class SafarRegistration(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"

    trip = models.ForeignKey(SafarTrip, on_delete=models.CASCADE, related_name="registrations")
    name = models.CharField(max_length=160)
    mobile = models.CharField(max_length=20)
    party_size = models.PositiveSmallIntegerField(default=0)
    note = models.TextField(blank=True, default="")
    status = models.CharField(
        max_length=12, choices=Status.choices, default=Status.PENDING, db_index=True
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
