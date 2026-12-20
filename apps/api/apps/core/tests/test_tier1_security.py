"""Tier 1 security, privacy, and financial integrity tests."""

from decimal import Decimal

import pytest
from django.contrib import admin
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.test import RequestFactory
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.accounts.models import Fund, LedgerEntry
from apps.content.models import ContactMessage, GalleryAlbum, GalleryMedia
from apps.core.models import AuditLog
from apps.donations import shurjopay
from apps.donations.models import Donation, PaymentTransaction, Receipt, ReceiptCounter
from apps.donations.services import verify_donation
from apps.mahfil.models import BookingRequest
from apps.members.models import MembershipApplication
from apps.safar.models import SafarRegistration, SafarTrip
from apps.users.models import Profile, Role

PASSWORD = "test-password-123"


@pytest.fixture
def make_user(db):
    def _make(email, role):
        user = User.objects.create_user(username=email, email=email, password=PASSWORD)
        Profile.objects.create(user=user, role=role)
        return user

    return _make


def client_for(user):
    c = APIClient()
    token, _ = Token.objects.get_or_create(user=user)
    c.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return c


@pytest.mark.django_db
def test_pii_queues_block_anonymous_reads_and_allow_editor(make_user):
    msg = ContactMessage.objects.create(name="Ali", mobile="01711111111", message="hi")
    bk = BookingRequest.objects.create(
        code="BK-1", name="Babu", mobile="01722222222", event_type_en="waz"
    )
    app = MembershipApplication.objects.create(
        type="donor", name="C", mobile="01733333333", village="V"
    )
    trip = SafarTrip.objects.create(
        slug="t-1", destination_bn="মুছাপুর", destination_en="Musapur", status="upcoming"
    )
    reg = SafarRegistration.objects.create(trip=trip, name="D", mobile="01744444444")

    anon = APIClient()
    for list_url, detail_url in [
        ("/api/v1/content/contact-messages/", f"/api/v1/content/contact-messages/{msg.id}/"),
        ("/api/v1/mahfil/bookings/", f"/api/v1/mahfil/bookings/{bk.id}/"),
        ("/api/v1/members/applications/", f"/api/v1/members/applications/{app.id}/"),
        ("/api/v1/safar/registrations/", f"/api/v1/safar/registrations/{reg.id}/"),
    ]:
        assert anon.get(list_url).status_code in (401, 403), list_url
        assert anon.get(detail_url).status_code in (401, 403), detail_url

    # Anonymous create still works
    assert anon.post(
        "/api/v1/content/contact-messages/",
        {"name": "New", "mobile": "01755555555", "message": "Salam"},
        format="json",
    ).status_code == 201

    # Editor can read all four
    editor = client_for(make_user("editor@t.local", Role.CONTENT_EDITOR))
    for url in [
        "/api/v1/content/contact-messages/",
        "/api/v1/mahfil/bookings/",
        "/api/v1/members/applications/",
        "/api/v1/safar/registrations/",
    ]:
        assert editor.get(url).status_code == 200, url


@pytest.mark.django_db
def test_donation_by_ref_is_minimal_non_pii(db):
    Donation.objects.create(
        purpose="general",
        amount=Decimal("1000.00"),
        status="pending",
        transaction_ref="TXN-MIN-1",
        date="2026-12-20",
        donor_name_en="Secret Donor",
        donor_name_bn="গোপন দাতা",
        mobile="01799999999",
        email="secret@example.com",
    )
    resp = APIClient().get("/api/v1/donations/donations/by-ref/?ref=TXN-MIN-1")
    assert resp.status_code == 200
    data = resp.json()
    assert set(data.keys()) == {
        "transaction_ref",
        "status",
        "purpose",
        "amount",
        "receipt_no",
        "date",
        "anonymous",
    }
    assert "donor_name_en" not in data
    assert "mobile" not in data
    assert "email" not in data


@pytest.mark.django_db
def test_gallery_consent_gated_per_role(make_user):
    album = GalleryAlbum.objects.create(
        album_id="alb-consent", title_bn="a", title_en="a", year="2026", category="mahfil"
    )
    GalleryMedia.objects.create(
        album=album, kind="image", label_bn="ok", label_en="ok", guardian_consent=True
    )
    GalleryMedia.objects.create(
        album=album, kind="image", label_bn="no", label_en="no", guardian_consent=False
    )

    for c in (APIClient(), client_for(make_user("don@t.local", Role.DONOR_MEMBER))):
        r_list = c.get("/api/v1/content/gallery-albums/")
        assert r_list.status_code == 200
        labels = [m["label_en"] for m in r_list.json()["results"][0]["media"]]
        assert labels == ["ok"]

        r_det = c.get("/api/v1/content/gallery-albums/alb-consent/")
        assert r_det.status_code == 200
        assert [m["label_en"] for m in r_det.json()["media"]] == ["ok"]

    editor = client_for(make_user("ed2@t.local", Role.CONTENT_EDITOR))
    r_ed = editor.get("/api/v1/content/gallery-albums/alb-consent/")
    assert sorted(m["label_en"] for m in r_ed.json()["media"]) == ["no", "ok"]


@pytest.mark.django_db
def test_verified_donation_cannot_be_rejected(make_user):
    Fund.objects.get_or_create(
        code="general", defaults={"name_bn": "সাধারণ", "name_en": "General"}
    )
    d = Donation.objects.create(
        purpose="general", amount=Decimal("500.00"), status="pending",
        transaction_ref="TXN-GUARD-1", date="2026-12-20",
    )
    verify_donation(d, success=True)
    d.refresh_from_db()
    assert d.status == "verified"

    with pytest.raises(ValidationError):
        verify_donation(d, success=False)
    d.refresh_from_db()
    assert d.status == "verified"
    assert Receipt.objects.filter(donation=d).count() == 1
    assert LedgerEntry.objects.filter(source_type="donation").count() == 1

    # API reject also refuses with 400
    acc = client_for(make_user("acc@t.local", Role.ACCOUNTANT))
    assert acc.post(f"/api/v1/donations/donations/{d.id}/reject/", {}, format="json").status_code == 400
    d.refresh_from_db()
    assert d.status == "verified"


@pytest.mark.django_db
@pytest.mark.parametrize("bad_amount", [None, "", "not-a-number", "10.00"])
def test_shurjopay_callback_fails_closed_on_bad_amount(settings, monkeypatch, bad_amount):
    settings.SHURJOPAY_USERNAME = "u"
    settings.SHURJOPAY_PASSWORD = "p"
    Fund.objects.get_or_create(
        code="orphanage", defaults={"name_bn": "এতিমখানা", "name_en": "Orphanage"}
    )
    d = Donation.objects.create(
        purpose="orphanage", amount=Decimal("250.00"), status="pending",
        transaction_ref=f"TXN-BAD-{abs(hash(str(bad_amount))) % 10000}", date="2026-12-20",
    )
    PaymentTransaction.objects.create(
        donation=d, provider="shurjopay", provider_txn_id="sp-bad-1"
    )
    monkeypatch.setattr(
        shurjopay,
        "verify_order",
        lambda _oid: {"sp_code": "1000", "amount": bad_amount},
    )
    APIClient().get(f"/api/v1/donations/callback/?ref={d.transaction_ref}&sp_order_id=sp-bad-1")
    d.refresh_from_db()
    assert d.status == "failed"
    assert LedgerEntry.objects.count() == 0
    assert not Receipt.objects.exists()


@pytest.mark.django_db
def test_ledger_is_immutable_and_supports_single_reversal(make_user):
    fund, _ = Fund.objects.get_or_create(
        code="general", defaults={"name_bn": "সাধারণ", "name_en": "General"}
    )
    acc = client_for(make_user("acc2@t.local", Role.ACCOUNTANT))
    r_create = acc.post(
        "/api/v1/accounts/ledger/",
        {
            "fund_code": fund.code,
            "kind": "income",
            "amount": "1200.00",
            "category_bn": "দান",
            "category_en": "Donation",
            "date": "2026-12-20",
        },
        format="json",
    )
    assert r_create.status_code == 201
    entry_id = r_create.json()["id"]

    assert acc.patch(f"/api/v1/accounts/ledger/{entry_id}/", {"amount": "1"}, format="json").status_code == 405
    assert acc.put(f"/api/v1/accounts/ledger/{entry_id}/", {}, format="json").status_code == 405
    assert acc.delete(f"/api/v1/accounts/ledger/{entry_id}/").status_code == 405

    # Missing reason rejected
    assert acc.post(f"/api/v1/accounts/ledger/{entry_id}/reverse/", {}, format="json").status_code == 400

    # First reversal succeeds and nets to zero
    r_rev = acc.post(
        f"/api/v1/accounts/ledger/{entry_id}/reverse/",
        {"reason": "Duplicate entry"},
        format="json",
    )
    assert r_rev.status_code == 201
    assert r_rev.json()["kind"] == "expense"

    # Second reversal fails
    assert acc.post(
        f"/api/v1/accounts/ledger/{entry_id}/reverse/",
        {"reason": "Again"},
        format="json",
    ).status_code == 400

    summary = acc.get("/api/v1/accounts/funds/summary/").json()
    general = next(row for row in summary if row["fund"] == "general")
    assert Decimal(general["balance"]) == Decimal(0)


@pytest.mark.django_db
def test_django_admin_financial_models_are_read_only(db):
    admin.autodiscover()
    req = RequestFactory().get("/admin/")
    for model in (Donation, LedgerEntry, Receipt, PaymentTransaction, ReceiptCounter, AuditLog):
        ma = admin.site._registry[model]
        assert ma.has_add_permission(req) is False, model
        assert ma.has_change_permission(req) is False, model
        assert ma.has_delete_permission(req) is False, model
