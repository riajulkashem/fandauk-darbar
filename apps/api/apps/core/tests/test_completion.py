"""Completion-pass tests: httpOnly auth cookie + logout, PDF receipt and
monthly report, safar participant create, gallery upload, CSV export."""

import os
from decimal import Decimal

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.accounts.models import Fund, LedgerEntry
from apps.donations.models import Donation, Receipt
from apps.safar.models import SafarParticipant, SafarTrip
from apps.users.models import Person, Profile, Role

PASSWORD = "test12345"


@pytest.fixture
def make_user(db):
    def _make(email, role, person=None):
        from django.contrib.auth.models import User

        user = User.objects.create_user(username=email, email=email, password=PASSWORD)
        Profile.objects.create(user=user, role=role, person=person)
        return user

    return _make


def client_for(user):
    client = APIClient()
    token, _ = Token.objects.get_or_create(user=user)
    client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return client


@pytest.fixture
def person(db):
    return Person.objects.create(
        code="p-test", name_bn="পরীক্ষক (নমুনা)", name_en="Tester (Demo)",
        mobile="01700000099", village_bn="ফান্দাউক", village_en="Fandauk",
    )


@pytest.mark.django_db
def test_login_sets_httponly_cookie_and_logout_clears(make_user, person):
    make_user("don@test.local", Role.DONOR_MEMBER, person)
    client = APIClient()
    resp = client.post(
        "/api/v1/auth/token/",
        {"email": "don@test.local", "password": PASSWORD},
        format="json",
    )
    assert resp.status_code == 200
    cookie = resp.cookies.get("darbar-api-token")
    assert cookie is not None
    assert cookie["httponly"] != ""

    client.credentials(HTTP_AUTHORIZATION=f"Token {resp.data['token']}")
    out = client.post("/api/v1/auth/logout/", {}, format="json")
    assert out.status_code == 200
    # token deleted server-side: old token no longer authenticates
    assert client.get("/api/v1/auth/me/").status_code in (401, 403)


@pytest.mark.django_db
def test_receipt_pdf_owner_and_finance_only(make_user, person):
    Fund.objects.get_or_create(
        code="general", defaults={"name_bn": "সাধারণ", "name_en": "General"}
    )
    donation = Donation.objects.create(
        person=person, purpose="general", amount=Decimal(1000),
        status="verified", transaction_ref="OWN-PDF-1", date="2026-12-01",
        donor_name_en="Tester (Demo)",
    )
    Receipt.objects.create(donation=donation, number="DRB-2026-000001")
    pending = Donation.objects.create(
        person=person, purpose="general", amount=Decimal(10), status="pending",
        transaction_ref="PENDING-1", date="2026-12-01",
    )

    donor = make_user("don@test.local", Role.DONOR_MEMBER, person)
    other_person = Person.objects.create(
        code="p-other2", name_bn="অন্য", name_en="Other", mobile="01700000098"
    )
    other = make_user("other@test.local", Role.DONOR_MEMBER, other_person)
    accountant = make_user("acc@test.local", Role.ACCOUNTANT)
    editor = make_user("ed@test.local", Role.CONTENT_EDITOR)

    url = f"/api/v1/donations/donations/{donation.id}/receipt-pdf/"
    own = client_for(donor).get(url)
    assert own.status_code == 200
    assert own["Content-Type"].startswith("application/pdf")
    assert own.content.startswith(b"%PDF")

    assert client_for(accountant).get(url).status_code == 200
    assert client_for(other).get(url).status_code == 403
    assert client_for(editor).get(url).status_code == 403

    missing = client_for(donor).get(f"/api/v1/donations/donations/{pending.id}/receipt-pdf/")
    assert missing.status_code == 404


@pytest.mark.django_db
def test_monthly_report_pdf_finance_only(make_user):
    fund = Fund.objects.get_or_create(
        code="general", defaults={"name_bn": "সাধারণ", "name_en": "General"}
    )[0]
    accountant = make_user("acc@test.local", Role.ACCOUNTANT)
    editor = make_user("ed@test.local", Role.CONTENT_EDITOR)
    LedgerEntry.objects.create(
        fund=fund, kind="income", category_bn="দান", category_en="Donation",
        amount=Decimal(5000), source_type="manual", source_ref="R-1",
        date="2026-12-05", recorded_by=accountant,
    )
    ok = client_for(accountant).get("/api/v1/accounts/funds/monthly-report/?month=2026-12")
    assert ok.status_code == 200
    assert ok.content.startswith(b"%PDF")
    assert client_for(editor).get("/api/v1/accounts/funds/monthly-report/").status_code == 403


@pytest.mark.django_db
def test_safar_participant_create_finance_only(make_user, person):
    trip = SafarTrip.objects.create(
        slug="mushapur", destination_bn="মুছাপুর", destination_en="Mushapur",
        status="upcoming",
    )
    accountant = make_user("acc@test.local", Role.ACCOUNTANT)
    editor = make_user("ed@test.local", Role.CONTENT_EDITOR)
    url = f"/api/v1/safar/trips/{trip.slug}/participants/"
    resp = client_for(accountant).post(
        url, {"person_code": "p-test", "due": "4500", "paid": "2000"}, format="json"
    )
    assert resp.status_code == 201, resp.content
    assert SafarParticipant.objects.filter(trip=trip, person=person, paid=Decimal(2000)).exists()
    assert client_for(editor).post(
        url, {"person_code": "p-test", "due": "1", "paid": "1"}, format="json"
    ).status_code == 403


@pytest.mark.django_db
def test_gallery_media_upload(make_user, settings, tmp_path):
    settings.MEDIA_ROOT = str(tmp_path)
    from apps.content.models import GalleryAlbum, GalleryMedia

    album = GalleryAlbum.objects.create(
        album_id="test-album", title_bn="পরীক্ষা", title_en="Test", year="2026",
        category="mahfil",
    )
    editor = make_user("ed@test.local", Role.CONTENT_EDITOR)
    accountant = make_user("acc@test.local", Role.ACCOUNTANT)
    upload = SimpleUploadedFile(
        "photo.png", b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR", content_type="image/png"
    )
    resp = client_for(editor).post(
        f"/api/v1/content/gallery-albums/{album.album_id}/media/",
        {"file": upload, "guardian_consent": "true"},
        format="multipart",
    )
    assert resp.status_code == 201, resp.content
    media = GalleryMedia.objects.get(album=album)
    assert media.guardian_consent is True
    assert os.path.exists(media.file.path)

    upload2 = SimpleUploadedFile("photo2.png", b"x", content_type="image/png")
    denied = client_for(accountant).post(
        f"/api/v1/content/gallery-albums/{album.album_id}/media/",
        {"file": upload2},
        format="multipart",
    )
    assert denied.status_code == 403


@pytest.mark.django_db
def test_ledger_csv_export(make_user):
    fund = Fund.objects.get_or_create(
        code="general", defaults={"name_bn": "সাধারণ", "name_en": "General"}
    )[0]
    accountant = make_user("acc@test.local", Role.ACCOUNTANT)
    LedgerEntry.objects.create(
        fund=fund, kind="income", category_bn="দান", category_en="ExportCat",
        amount=Decimal(777), source_type="manual", source_ref="CSV-1",
        date="2026-12-05", recorded_by=accountant,
    )
    resp = client_for(accountant).get("/api/v1/accounts/ledger/export/")
    assert resp.status_code == 200
    body = resp.content.decode("utf-8-sig")
    assert "ExportCat" in body
    assert "777" in body
