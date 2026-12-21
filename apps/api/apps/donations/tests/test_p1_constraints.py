"""P1 tests: PaymentTransaction unique constraint."""

from decimal import Decimal

import pytest
from django.db import IntegrityError, transaction

from apps.donations.models import Donation, PaymentTransaction


@pytest.mark.django_db
def test_duplicate_provider_txn_id_raises_integrity_error():
    d = Donation.objects.create(
        purpose="general",
        amount=Decimal("500.00"),
        transaction_ref="TXN-DUP-1",
        date="2026-12-20",
    )
    PaymentTransaction.objects.create(
        donation=d,
        provider=PaymentTransaction.Provider.SHURJOPAY,
        provider_txn_id="sp-unique-1",
    )
    with pytest.raises(IntegrityError), transaction.atomic():
        PaymentTransaction.objects.create(
            donation=d,
            provider=PaymentTransaction.Provider.SHURJOPAY,
            provider_txn_id="sp-unique-1",
        )


@pytest.mark.django_db
def test_empty_provider_txn_id_allows_multiple_rows():
    d = Donation.objects.create(
        purpose="general",
        amount=Decimal("500.00"),
        transaction_ref="TXN-EMPTY-1",
        date="2026-12-20",
    )
    PaymentTransaction.objects.create(
        donation=d, provider=PaymentTransaction.Provider.BANK, provider_txn_id=""
    )
    PaymentTransaction.objects.create(
        donation=d, provider=PaymentTransaction.Provider.BANK, provider_txn_id=""
    )
    assert PaymentTransaction.objects.filter(donation=d, provider_txn_id="").count() == 2
