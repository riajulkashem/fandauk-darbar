"""Ledger services: posting entries in, computing totals out.

Totals are always computed from ledger rows, never stored.
"""

from django.db import transaction
from django.db.models import Sum
from django.utils import timezone

from apps.core.services import log_audit

from .models import Fund, LedgerEntry, PeriodClose


def income_expense(qs):
    """(income, expense) string totals by kind for a ledger queryset.

    Pending-approval manual entries are excluded everywhere totals are
    computed. A kind with no rows reports "0.00"; a null sum reports "0".
    """
    qs = qs.exclude(verification_status=LedgerEntry.Verification.PENDING)
    by_kind = {
        row["kind"]: str(row["total"] or 0)
        for row in qs.values("kind").annotate(total=Sum("amount"))
    }
    return by_kind.get("income", "0.00"), by_kind.get("expense", "0.00")


def fund_totals(entries_qs=None):
    """Per-fund [{fund, income, expense, balance}] in fund display order.

    ``entries_qs`` optionally restricts the ledger rows counted
    (e.g. one month); funds without rows still appear, with 0 totals.
    """
    base = LedgerEntry.objects.all() if entries_qs is None else entries_qs
    qs = base.exclude(verification_status=LedgerEntry.Verification.PENDING)
    by_fund = {}
    for row in qs.values("fund__code", "kind").annotate(total=Sum("amount")):
        by_fund.setdefault(row["fund__code"], {})[row["kind"]] = row["total"] or 0
    totals = []
    for fund in Fund.objects.order_by("sort_order", "code"):
        inc = by_fund.get(fund.code, {}).get("income", 0)
        exp = by_fund.get(fund.code, {}).get("expense", 0)
        totals.append(
            {"fund": fund.code, "income": inc, "expense": exp, "balance": inc - exp}
        )
    return totals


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
    verification_status=None,
):
    """Post one income/expense row and audit-log it.

    `category`/`description` are {bn, en} dicts. Fund must exist
    (seeded); amounts are stored positive, direction comes from `kind`.
    """
    fund = Fund.objects.get(code=fund_code)
    if isinstance(date, str):
        from django.utils.dateparse import parse_date

        date = parse_date(date)
    entry_date = date or timezone.localdate()
    if PeriodClose.objects.filter(year=entry_date.year, month=entry_date.month).exists():
        raise ValueError(
            f"Accounting period {entry_date.year}-{entry_date.month:02d} is closed."
        )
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
        verification_status=verification_status or LedgerEntry.Verification.VERIFIED,
        date=entry_date,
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
