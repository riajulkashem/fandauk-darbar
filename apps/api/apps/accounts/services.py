"""Ledger posting service — the single path into the accounts book."""

from django.db import transaction
from django.utils import timezone

from apps.core.services import log_audit

from .models import Fund, LedgerEntry


@transaction.atomic
def post_entry(
    *,
    fund_code,
    kind,
    amount,
    category,
    description=None,
    source_type,
    source_ref="",
    recorded_by=None,
    date=None,
    audit=True,
):
    """Post one income/expense row and audit-log it.

    `category`/`description` are {bn, en} dicts. Fund must exist
    (seeded); amounts are stored positive, direction comes from `kind`.
    """
    fund = Fund.objects.get(code=fund_code)
    entry = LedgerEntry.objects.create(
        fund=fund,
        kind=kind,
        category_bn=category.get("bn", ""),
        category_en=category.get("en", ""),
        description_bn=(description or {}).get("bn", ""),
        description_en=(description or {}).get("en", ""),
        amount=amount,
        source_type=source_type,
        source_ref=source_ref,
        recorded_by=recorded_by if getattr(recorded_by, "is_authenticated", False) else None,
        date=date or timezone.localdate(),
    )
    if audit:
        log_audit(
            recorded_by,
            "finance",
            {
                "bn": "হিসাবপত্রে এন্ট্রি পোস্ট করা হয়েছে",
                "en": "Entry posted to ledger",
            },
            target={"bn": entry.source_ref, "en": entry.source_ref},
            after={
                "entry_id": entry.id,
                "fund": fund_code,
                "kind": kind,
                "amount": str(amount),
                "source_type": source_type,
                "source_ref": source_ref,
            },
        )
    return entry
