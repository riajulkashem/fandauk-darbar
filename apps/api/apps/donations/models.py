"""Donations, shurjoPay transactions and receipts.

A donation counts as paid only after server-side verification
(`services.verify_donation`): status -> verified, receipt issued,
ledger entry posted. Provider credentials live in settings/env only.
"""

from django.db import models

from apps.core.models import AuditedModel


class Donation(AuditedModel):
    class Purpose(models.TextChoices):
        ORPHANAGE = "orphanage", "Orphanage"
        HAFIZI = "hafizi", "Hafizi Madrasa"
        ALIA = "alia", "Alia Madrasa"
        COMPLEX = "complex", "Complex project"
        MAHFIL = "mahfil", "Mahfil"
        SAFAR = "safar", "Safar trip"
        GENERAL = "general", "General fund"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending verification"
        VERIFIED = "verified", "Verified"
        FAILED = "failed", "Failed"
        CANCELLED = "cancelled", "Cancelled"

    person = models.ForeignKey(
        "users.Person",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="donations",
    )
    donor_name_bn = models.CharField(max_length=160, blank=True, default="")
    donor_name_en = models.CharField(max_length=160, blank=True, default="")
    anonymous = models.BooleanField(default=False)
    mobile = models.CharField(max_length=20, blank=True, default="")
    email = models.EmailField(blank=True, default="")
    purpose = models.CharField(max_length=16, choices=Purpose.choices, db_index=True)
    institution = models.ForeignKey(
        "institutions.Institution",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="donations",
    )
    complex_project = models.ForeignKey(
        "members.ComplexProject",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="donations",
    )
    safar_trip = models.ForeignKey(
        "safar.SafarTrip",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="donations",
    )
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    channel_code = models.CharField(max_length=32, blank=True, default="")
    channel_bn = models.CharField(max_length=120, blank=True, default="")
    channel_en = models.CharField(max_length=120, blank=True, default="")
    status = models.CharField(
        max_length=12, choices=Status.choices, default=Status.PENDING, db_index=True
    )
    transaction_ref = models.CharField(max_length=64, unique=True, db_index=True)
    date = models.DateField(db_index=True)

    class Meta:
        ordering = ["-date", "-id"]

    def __str__(self):
        return f"{self.purpose} ৳{self.amount} [{self.status}] {self.transaction_ref}"


class PaymentTransaction(AuditedModel):
    class Provider(models.TextChoices):
        SHURJOPAY = "shurjopay", "shurjoPay"
        MOCK = "mock", "Mock gateway (dev only)"
        BANK = "bank", "Bank transfer"
        CASH = "cash", "Cash"

    class Status(models.TextChoices):
        INITIATED = "initiated", "Initiated"
        SUCCESS = "success", "Success"
        FAILED = "failed", "Failed"
        CANCELLED = "cancelled", "Cancelled"

    donation = models.ForeignKey(
        Donation, on_delete=models.CASCADE, related_name="transactions"
    )
    provider = models.CharField(max_length=16, choices=Provider.choices, db_index=True)
    provider_txn_id = models.CharField(max_length=96, blank=True, default="")
    status = models.CharField(
        max_length=12, choices=Status.choices, default=Status.INITIATED, db_index=True
    )
    payload = models.JSONField(default=dict, blank=True)
    initiated_at = models.DateTimeField(auto_now_add=True)
    verified_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["provider", "provider_txn_id"],
                condition=~models.Q(provider_txn_id=""),
                name="uniq_payment_provider_txn_id_nonempty",
            )
        ]

    def __str__(self):
        return f"{self.provider} {self.provider_txn_id} [{self.status}]"


class Receipt(AuditedModel):
    donation = models.OneToOneField(
        Donation, on_delete=models.CASCADE, related_name="receipt"
    )
    number = models.CharField(max_length=32, unique=True, db_index=True)
    issued_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.number


class ReceiptCounter(AuditedModel):
    """Per-year receipt sequence, incremented under row lock.

    ``count()+1`` on Receipt raced under concurrent verification
    (two transactions read the same count and collide on the unique
    number). The counter row is locked with ``select_for_update``
    inside the verification transaction, so numbers are unique by
    construction. Seeded from the highest existing receipt number
    for the year when the row is first created.
    """

    year = models.PositiveIntegerField(unique=True)
    last_number = models.PositiveIntegerField(default=0)

    def __str__(self):
        return f"DRB-{self.year}-counter@{self.last_number}"
