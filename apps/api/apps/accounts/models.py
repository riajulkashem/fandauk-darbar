"""Accounts (হিসাব কিতাব) — the main ledger.

All module income/expense posts here through ``services.post_entry``.
Totals are computed by aggregation, never stored or hand-adjusted.
"""

from django.conf import settings
from django.db import models

from apps.core.models import AuditedModel


class Fund(AuditedModel):
    """Money buckets. Codes mirror donation purposes plus ``safar``."""

    code = models.SlugField(max_length=32, unique=True)
    name_bn = models.CharField(max_length=120)
    name_en = models.CharField(max_length=120)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "code"]

    def __str__(self):
        return self.code


class LedgerEntry(AuditedModel):
    class Kind(models.TextChoices):
        INCOME = "income", "Income"
        EXPENSE = "expense", "Expense"

    class Source(models.TextChoices):
        DONATION = "donation", "Donation"
        SAFAR = "safar", "Safar"
        INSTITUTION = "institution", "Institution"
        MANUAL = "manual", "Manual entry"

    fund = models.ForeignKey(Fund, on_delete=models.PROTECT, related_name="entries")
    kind = models.CharField(max_length=10, choices=Kind.choices, db_index=True)
    category_bn = models.CharField(max_length=160)
    category_en = models.CharField(max_length=160)
    description_bn = models.TextField(blank=True, default="")
    description_en = models.TextField(blank=True, default="")
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    source_type = models.CharField(max_length=16, choices=Source.choices, db_index=True)
    source_ref = models.CharField(max_length=120, blank=True, default="", db_index=True)
    date = models.DateField(db_index=True)
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="recorded_entries",
    )
    reverses = models.OneToOneField(
        "self",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="reversed_by",
    )

    class Meta:
        ordering = ["-date", "-id"]

    def __str__(self):
        return f"{self.kind} ৳{self.amount} [{self.fund_id}] {self.source_ref}"
