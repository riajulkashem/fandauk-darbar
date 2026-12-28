"""Small-decision remediations: gated voucher serving, channel
validation, donation-year receipt numbers, dashboard email health and
seed-counter honesty."""

from datetime import date
from decimal import Decimal

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient

from apps.accounts.models import Fund, LedgerEntry
from apps.core.management.commands.seed_demo import Command as SeedCommand
from apps.core.models import EmailNotification
from apps.donations.models import Donation
from apps.donations.services import verify_donation
from apps.messaging.models import Campaign, MessageDelivery
from apps.users.models import Person, Profile, Role

PASSWORD = "test-password-123"


def client_for(user):
    from rest_framework.authtoken.models import Token

    c = APIClient()
    token, _ = Token.objects.get_or_create(user=user)
    c.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return c


def make_user(db, email, role):
    from django.contrib.auth.models import User

    user = User.objects.create_user(username=email, email=email, password=PASSWORD)
    Profile.objects.create(user=user, role=role)
    return user


@pytest.mark.django_db
def test_voucher_file_is_finance_gated(db):
    fund = Fund.objects.create(code="general", name_bn="সাধারণ", name_en="General")
    accountant = make_user(db, "acc-vf@test.local", Role.ACCOUNTANT)
    editor = make_user(db, "ed-vf@test.local", Role.CONTENT_EDITOR)
    entry = LedgerEntry.objects.create(
        fund=fund, kind="income", category_bn="দান", category_en="Donation",
        amount=Decimal(500), source_type="manual", source_ref="V-1",
        date=date(2026, 12, 24), recorded_by=accountant,
    )
    entry.voucher = SimpleUploadedFile(
        "v.pdf", b"%PDF-1.4 fake voucher", content_type="application/pdf"
    )
    entry.save()

    ok = client_for(accountant).get(f"/api/v1/accounts/ledger/{entry.id}/voucher-file/")
    assert ok.status_code == 200
    assert ok["Content-Type"] == "application/pdf"
    assert b"".join(ok.streaming_content).startswith(b"%PDF")

    assert client_for(editor).get(
        f"/api/v1/accounts/ledger/{entry.id}/voucher-file/"
    ).status_code == 403
    assert APIClient().get(
        f"/api/v1/accounts/ledger/{entry.id}/voucher-file/"
    ).status_code in (401, 403)

    # The serializer never leaks the raw /media/ path.
    from apps.accounts.serializers import LedgerEntrySerializer

    row = LedgerEntrySerializer(entry).data
    assert "voucher-file" in row["voucher_url"]
    assert "/media/" not in row["voucher_url"]


@pytest.mark.django_db
def test_contact_channels_are_validated(db):
    editor = make_user(db, "ed-ch@test.local", Role.CONTENT_EDITOR)
    person = Person.objects.create(
        code="m-ch", name_bn="ক", name_en="K", mobile="01700000077"
    )
    bad = client_for(editor).post(
        "/api/v1/messaging/contacts/",
        {"person": person.id, "channels": ["sms", "telegram"], "opted_in": True},
        format="json",
    )
    assert bad.status_code == 400
    good = client_for(editor).post(
        "/api/v1/messaging/contacts/",
        {"person": person.id, "channels": ["sms", "whatsapp"], "opted_in": True},
        format="json",
    )
    assert good.status_code in (200, 201)


@pytest.mark.django_db
def test_receipt_year_follows_donation_date(db):
    Fund.objects.get_or_create(
        code="general", defaults={"name_bn": "সাধারণ", "name_en": "General"}
    )
    d = Donation.objects.create(
        purpose="general", amount=Decimal(500), status="pending",
        transaction_ref="TXN-YEAR-1", date=date(2020, 3, 1),
    )
    verify_donation(d, success=True)
    d.refresh_from_db()
    # Number carries the DONATION year — a backdated import files under
    # the year it belongs to, not the year it was verified.
    assert d.receipt.number.startswith("DRB-2020-")


@pytest.mark.django_db
def test_dashboard_exposes_failed_email_count(db):
    sup = make_user(db, "sup-em@test.local", Role.SUPER_ADMIN)
    EmailNotification.objects.create(
        recipient="x@example.com", subject="s", kind="donation_receipt",
        status="failed", error="connection refused",
    )
    resp = client_for(sup).get("/api/v1/admin/dashboard/")
    assert resp.status_code == 200
    assert resp.data["failedEmails7d"] >= 1


@pytest.mark.django_db
def test_seed_campaign_counters_match_real_deliveries(db, settings):
    settings.DEBUG = True
    SeedCommand().handle()
    sent = Campaign.objects.filter(status="sent")
    assert sent.exists()
    for campaign in sent:
        deliveries = MessageDelivery.objects.filter(campaign=campaign)
        assert deliveries.exists(), "sent campaigns must own delivery rows"
        assert campaign.recipients == deliveries.count()
        assert campaign.delivered == deliveries.filter(status="delivered").count()
    # Draft campaigns carry no invented funnel either.
    for campaign in Campaign.objects.filter(status="draft"):
        assert campaign.recipients == 0
        assert campaign.delivered == 0
