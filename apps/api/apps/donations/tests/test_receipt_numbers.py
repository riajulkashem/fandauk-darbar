"""Receipt numbering: allocated from the locked ReceiptCounter row,
not count()+1, so concurrent verifications cannot collide."""

import pytest
from django.utils import timezone

from apps.accounts.models import Fund
from apps.donations.models import Donation, Receipt, ReceiptCounter
from apps.donations.services import verify_donation


@pytest.fixture
def fund(db):
    return Fund.objects.create(
        code="general", name_bn="সাধারণ", name_en="General"
    )


def make_donation(ref):
    return Donation.objects.create(
        purpose="general",
        amount=100,
        status="pending",
        transaction_ref=ref,
        date=timezone.localdate(),
    )


@pytest.mark.django_db
def test_verify_allocates_sequential_numbers(fund):
    year = timezone.localdate().year
    d1 = make_donation("RC-1")
    d2 = make_donation("RC-2")
    verify_donation(d1, success=True)
    verify_donation(d2, success=True)
    assert d1.receipt.number == f"DRB-{year}-000001"
    assert d2.receipt.number == f"DRB-{year}-000002"
    assert ReceiptCounter.objects.get(year=year).last_number == 2


@pytest.mark.django_db
def test_counter_seeded_from_existing_receipts(fund):
    year = timezone.localdate().year
    existing = make_donation("RC-OLD")
    Receipt.objects.create(donation=existing, number=f"DRB-{year}-000041")
    assert not ReceiptCounter.objects.filter(year=year).exists()

    d = make_donation("RC-NEW")
    verify_donation(d, success=True)
    assert d.receipt.number == f"DRB-{year}-000042"


@pytest.mark.django_db
def test_reverify_does_not_consume_a_number(fund):
    year = timezone.localdate().year
    d = make_donation("RC-DUP")
    verify_donation(d, success=True)
    verify_donation(d, success=True)
    assert Receipt.objects.filter(donation=d).count() == 1
    assert ReceiptCounter.objects.get(year=year).last_number == 1
