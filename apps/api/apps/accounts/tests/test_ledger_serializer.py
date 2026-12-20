"""P2 tests: LedgerEntrySerializer exposes read-only reverses field."""

from decimal import Decimal

import pytest

from apps.accounts.models import Fund, LedgerEntry
from apps.accounts.serializers import LedgerEntrySerializer


@pytest.mark.django_db
def test_ledger_serializer_exposes_readonly_reverses():
    fund, _ = Fund.objects.get_or_create(
        code="general", defaults={"name_bn": "সাধারণ", "name_en": "General"}
    )
    orig = LedgerEntry.objects.create(
        fund=fund,
        kind=LedgerEntry.Kind.INCOME,
        category_bn="দান",
        category_en="Donation",
        amount=Decimal("500.00"),
        date="2026-12-20",
    )
    rev = LedgerEntry.objects.create(
        fund=fund,
        kind=LedgerEntry.Kind.EXPENSE,
        category_bn="বাতিল",
        category_en="Reversal",
        amount=Decimal("500.00"),
        reverses=orig,
        date="2026-12-20",
    )
    data = LedgerEntrySerializer(rev).data
    assert data["reverses"] == orig.id
    assert "reverses" in LedgerEntrySerializer.Meta.read_only_fields
