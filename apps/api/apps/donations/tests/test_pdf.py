"""Bilingual PDF receipts: embedded shaped Bengali, real pagination,
and honest email behaviour when the attachment cannot be built."""

import re
from decimal import Decimal

import pytest
from django.core import mail

from apps.accounts.models import Fund
from apps.donations.models import Donation, Receipt
from apps.donations.pdf import build_pdf, receipt_lines
from apps.donations.services import verify_donation

BENGALI_NAME = "মোঃ রফিকুল ইসলাম"


def _donation(**kwargs):
    defaults = {
        "purpose": "general",
        "amount": Decimal("1500.00"),
        "status": "verified",
        "transaction_ref": "TXN-PDF-1",
        "date": "2026-12-24",
        "donor_name_bn": BENGALI_NAME,
        "donor_name_en": "Md. Rafikul Islam",
        "email": "donor@example.com",
    }
    defaults.update(kwargs)
    return Donation.objects.create(**defaults)


def test_receipt_lines_are_bilingual_and_unmangled(db):
    d = _donation()
    lines = receipt_lines(d, "DRB-2026-000123")
    texts = [t for t, _, _ in lines]
    # The Bengali donor name survives verbatim — the old builder's
    # latin-1 pass would have turned every Bangla char into '?'.
    assert any(BENGALI_NAME in t for t in texts)
    assert any("ফান্দাউক দরবার শরীফ" in t for t in texts)
    assert any("দান রসিদ" in t for t in texts)


def test_receipt_pdf_embeds_bengali_font(db):
    out = build_pdf(receipt_lines(_donation(), "DRB-2026-000123"), title="Donation Receipt")
    assert out.startswith(b"%PDF")
    # The embedded font (not a base-14 substitute) is what makes the
    # Bengali text renderable.
    assert b"NotoSansBengali" in out


def test_build_pdf_paginates_instead_of_truncating(db):
    lines = [
        (f"যাচাইকৃত দান রসিদ নম্বর — verified receipt line {i}", 12, i % 7 == 0)
        for i in range(300)
    ]
    out = build_pdf(lines, title="Long Document")
    count = int(re.search(rb"/Count (\d+)", out).group(1))
    assert count > 1, "long content must flow onto new pages, not vanish"


def test_anonymous_receipt_hides_identity(db):
    d = _donation(anonymous=True, donor_name_bn="", donor_name_en="")
    texts = [t for t, _, _ in receipt_lines(d, "DRB-2026-000124")]
    assert any("গোপন দাতা" in t for t in texts)


@pytest.mark.django_db
def test_verified_donation_email_carries_receipt_attachment():
    Fund.objects.get_or_create(
        code="general", defaults={"name_bn": "সাধারণ", "name_en": "General"}
    )
    d = _donation(status="pending")
    mail.outbox = []
    verify_donation(d, success=True)
    assert len(mail.outbox) == 1
    msg = mail.outbox[0]
    assert msg.attachments, "the receipt PDF must ride the verification email"
    filename, content, _mimetype = msg.attachments[0]
    assert filename.endswith(".pdf")
    assert content.startswith(b"%PDF")
    assert b"NotoSansBengali" in content


@pytest.mark.django_db
def test_receipt_pdf_failure_is_loud_not_silent(monkeypatch):
    Fund.objects.get_or_create(
        code="general", defaults={"name_bn": "সাধারণ", "name_en": "General"}
    )
    d = _donation(status="pending")

    def boom(lines, title="Document"):
        raise RuntimeError("pdf exploded")

    monkeypatch.setattr("apps.donations.pdf.build_pdf", boom)
    logged = []
    monkeypatch.setattr(
        "apps.donations.services.logger",
        type("L", (), {"exception": staticmethod(lambda *a, **k: logged.append(a))})(),
    )
    mail.outbox = []
    verify_donation(d, success=True)  # must not raise
    assert logged, "a PDF build failure must be logged, never swallowed"
    assert len(mail.outbox) == 1
    assert not mail.outbox[0].attachments
    # The donor is told the attachment is missing instead of a silent drop.
    assert "রসিদ PDF সংযুক্ত করা যায়নি" in mail.outbox[0].body
    assert "could not be attached" in mail.outbox[0].body
    receipt = Receipt.objects.get(donation=d)
    assert receipt.number  # verification itself still completed
