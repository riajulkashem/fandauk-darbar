"""Tier 2 security hardening tests: throttling, uploads, AuditLog, nisab, CSV."""

import pytest
from django.contrib.auth.models import User
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.accounts.models import Fund, LedgerEntry
from apps.content.models import GalleryAlbum
from apps.core.models import AuditLog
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
def test_audit_log_super_admin_only_and_immutable(make_user):
    entry = AuditLog.objects.create(kind="finance", action_bn="a", action_en="a")
    acc = client_for(make_user("acc-audit@t.local", Role.ACCOUNTANT))
    sup = client_for(make_user("sup-audit@t.local", Role.SUPER_ADMIN))

    assert acc.get("/api/v1/admin/audit/").status_code == 403
    r_sup = sup.get("/api/v1/admin/audit/")
    assert r_sup.status_code == 200
    assert set(r_sup.json()) >= {"count", "next", "previous", "results"}

    with pytest.raises(ValueError):
        entry.action_en = "tampered"
        entry.save()
    with pytest.raises(ValueError):
        entry.delete()
    with pytest.raises(ValueError):
        AuditLog.objects.filter(pk=entry.pk).update(action_en="tampered")
    with pytest.raises(ValueError):
        AuditLog.objects.filter(pk=entry.pk).delete()


@pytest.mark.django_db
def test_nisab_write_requires_super_admin(make_user):
    editor = client_for(make_user("ed-nisab@t.local", Role.CONTENT_EDITOR))
    sup = client_for(make_user("sup-nisab@t.local", Role.SUPER_ADMIN))
    payload = {
        "gold_per_gram": "15000.00",
        "silver_per_gram": "180.00",
        "effective_date": "2026-12-20",
        "verify": True,
    }
    assert APIClient().get("/api/v1/islamic-tools/nisab-rates/").status_code == 200
    assert editor.post("/api/v1/islamic-tools/nisab-rates/", payload, format="json").status_code == 403
    assert sup.post("/api/v1/islamic-tools/nisab-rates/", payload, format="json").status_code == 201


@pytest.mark.django_db
def test_gallery_upload_validation(make_user):
    GalleryAlbum.objects.create(
        album_id="alb-up", title_bn="a", title_en="a", year="2026", category="mahfil"
    )
    editor = client_for(make_user("ed-up@t.local", Role.CONTENT_EDITOR))
    url = "/api/v1/content/gallery-albums/alb-up/media/"

    # Reject SVG
    svg = SimpleUploadedFile("bad.svg", b"<svg></svg>", content_type="image/svg+xml")
    assert editor.post(url, {"file": svg}, format="multipart").status_code == 400

    # Reject spoofed PNG (wrong magic bytes)
    spoof = SimpleUploadedFile("fake.png", b"NOTAPNGFILEHEADER", content_type="image/png")
    assert editor.post(url, {"file": spoof}, format="multipart").status_code == 400

    # Accept valid minimal PNG signature
    png = SimpleUploadedFile(
        "ok.png",
        b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR",
        content_type="image/png",
    )
    r_ok = editor.post(url, {"file": png, "guardian_consent": "true"}, format="multipart")
    assert r_ok.status_code == 201
    assert r_ok.json()["label_en"].endswith(".png")
    assert "ok.png" not in r_ok.json()["label_en"]


@pytest.mark.django_db
def test_ledger_csv_export_escapes_formulas(make_user):
    fund, _ = Fund.objects.get_or_create(
        code="general", defaults={"name_bn": "সাধারণ", "name_en": "General"}
    )
    LedgerEntry.objects.create(
        fund=fund,
        kind="income",
        category_bn="=CMD|' /C calc'!A0",
        category_en="+SUM(1,1)",
        description_bn="-danger",
        description_en="@mention",
        amount="10.00",
        source_type="manual",
        date="2026-12-20",
    )
    acc = client_for(make_user("acc-csv@t.local", Role.ACCOUNTANT))
    body = acc.get("/api/v1/accounts/ledger/export/").content.decode("utf-8-sig")
    assert "'=CMD" in body
    assert "'+SUM" in body
    assert "'-danger" in body
    assert "'@mention" in body


@pytest.mark.django_db
def test_login_throttle_returns_429():
    cache.clear()
    c = APIClient()
    statuses = [
        c.post(
            "/api/v1/auth/token/",
            {"email": "nobody@example.com", "password": "wrong"},
            format="json",
        ).status_code
        for _ in range(12)
    ]
    assert 429 in statuses
    cache.clear()
