"""Donation verification — the only path from pending to paid/posted."""

import secrets

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import LedgerEntry
from apps.accounts.services import post_entry
from apps.core.services import log_audit

from .models import Donation, PaymentTransaction, Receipt

DEFAULT_BANK_DETAILS = {
    "bankName": {"bn": "[ব্যাংকের নাম যাচাই প্রয়োজন]", "en": "[Bank name to be verified]"},
    "accountName": {
        "bn": "[হিসাবের নাম যাচাই প্রয়োজন]",
        "en": "[Account name to be verified]",
    },
    "accountNo": "[0000 0000 0000]",
    "branch": {"bn": "[শাখা যাচাই প্রয়োজন]", "en": "[Branch to be verified]"},
    "verify": True,
}

PURPOSE_CATEGORY = {
    "orphanage": {"bn": "এতিমখানা দান", "en": "Orphanage donation"},
    "hafizi": {"bn": "হাফিজিয়া মাদ্রাসা দান", "en": "Hafizi Madrasa donation"},
    "alia": {"bn": "আলিয়া মাদ্রাসা দান", "en": "Alia Madrasa donation"},
    "complex": {"bn": "কমপ্লেক্স প্রকল্প দান", "en": "Complex project donation"},
    "mahfil": {"bn": "মাহফিল দান", "en": "Mahfil donation"},
    "general": {"bn": "সাধারণ দান", "en": "General donation"},
}


def new_transaction_ref() -> str:
    return f"TXN-{timezone.now():%Y%m%d}-{secrets.token_hex(4).upper()}"


def next_receipt_number() -> str:
    year = timezone.localdate().year
    count = Receipt.objects.filter(number__startswith=f"DRB-{year}-").count()
    return f"DRB-{year}-{(count + 1):06d}"


@transaction.atomic
def verify_donation(
    donation: Donation, *, actor=None, success=True, txn=None, cancelled=False
) -> Donation:
    """Mark a donation paid/rejected server-side. Idempotent on success.

    On success: receipt issued + ledger entry posted (fund = purpose)
    + audit log. On failure: status failed, nothing posted. On
    cancelled (customer aborted at the gateway): status cancelled.
    """
    if donation.status == Donation.Status.VERIFIED and success:
        return donation

    now = timezone.now()
    txn = txn or donation.transactions.order_by("-initiated_at").first()
    if txn:
        txn.status = (
            PaymentTransaction.Status.SUCCESS
            if success
            else PaymentTransaction.Status.CANCELLED
            if cancelled
            else PaymentTransaction.Status.FAILED
        )
        txn.verified_at = now
        txn.save(update_fields=["status", "verified_at"])

    if not success:
        donation.status = (
            Donation.Status.CANCELLED if cancelled else Donation.Status.FAILED
        )
        donation.save(update_fields=["status"])
        log_audit(
            actor,
            "finance",
            {
                "bn": "দান বাতিল হিসেবে চিহ্নিত করা হয়েছে" if cancelled else "দান ব্যর্থ হিসেবে চিহ্নিত করা হয়েছে",
                "en": "Donation marked cancelled" if cancelled else "Donation marked failed",
            },
            target={"bn": donation.transaction_ref, "en": donation.transaction_ref},
            after={"donation_id": donation.id, "status": donation.status},
        )
        return donation

    donation.status = Donation.Status.VERIFIED
    donation.save(update_fields=["status"])
    receipt, _ = Receipt.objects.get_or_create(
        donation=donation, defaults={"number": next_receipt_number()}
    )
    already_posted = LedgerEntry.objects.filter(
        source_type=LedgerEntry.Source.DONATION, source_ref=receipt.number
    ).exists()
    if not already_posted:
        donor = (
            {"bn": "নাম গোপন", "en": "Anonymous"}
            if donation.anonymous
            else {"bn": donation.donor_name_bn, "en": donation.donor_name_en}
        )
        post_entry(
            fund_code=donation.purpose,
            kind=LedgerEntry.Kind.INCOME,
            amount=donation.amount,
            category=PURPOSE_CATEGORY.get(
                donation.purpose, {"bn": "দান", "en": "Donation"}
            ),
            description={
                "bn": f"যাচাইকৃত অনলাইন দান — {donor['bn']}",
                "en": f"Verified online donation — {donor['en']}",
            },
            source_type=LedgerEntry.Source.DONATION,
            source_ref=receipt.number,
            recorded_by=actor,
            date=donation.date,
        )
    log_audit(
        actor,
        "finance",
        {"bn": "দান যাচাই করে হিসাবপত্রে পোস্ট করা হয়েছে", "en": "Donation verified and posted"},
        target={"bn": receipt.number, "en": receipt.number},
        after={"donation_id": donation.id, "receipt": receipt.number, "status": "verified"},
    )
    return donation


def mock_provider_enabled() -> bool:
    """Mock gateway iff DEBUG **and** no shurjoPay merchant is configured.

    Credentials decide the provider: set SHURJOPAY_USERNAME/PASSWORD
    (any DEBUG value) and the real gateway is used; leave them blank
    under DEBUG=False and initiation fails with 503 — a production
    deploy can never silently verify unpaid donations via the mock.
    """
    from .shurjopay import is_configured

    return bool(settings.DEBUG) and not is_configured()
