"""Phase 3 finance: maker-checker pending, period close, voucher, fund CRUD."""

from datetime import date
from decimal import Decimal

import pytest
from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.accounts.models import Fund, LedgerEntry, PeriodClose
from apps.accounts.services import fund_totals, post_entry
from apps.users.models import Profile, Role


def _client_for(email, role):
    user = User.objects.create_user(username=email, email=email, password="pw-123456")
    Profile.objects.create(user=user, role=role)
    client = APIClient()
    token, _ = Token.objects.get_or_create(user=user)
    client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return client


@pytest.fixture
def fund(db):
    return Fund.objects.create(code="general", name_bn="সাধারণ", name_en="General")


def _payload(**over):
    base = {
        "fund_code": "general", "kind": "income", "amount": "1000",
        "category_bn": "দান", "category_en": "Donation",
        "date": "2026-12-01",
    }
    base.update(over)
    return base


@pytest.mark.django_db
def test_accountant_entry_pending_until_super_approves(fund):
    accountant = _client_for("acc-p@test.local", Role.ACCOUNTANT)
    resp = accountant.post("/api/v1/accounts/ledger/", _payload(), format="json")
    assert resp.status_code == 201
    assert resp.data["verification_status"] == "pending"
    entry_id = resp.data["id"]
    # Pending entries are excluded from computed totals.
    totals = {t["fund"]: t for t in fund_totals()}
    assert totals["general"]["income"] == Decimal(0)
    # Accountant cannot self-approve.
    assert accountant.post(f"/api/v1/accounts/ledger/{entry_id}/approve/").status_code == 403
    sup = _client_for("sup-p@test.local", Role.SUPER_ADMIN)
    ok = sup.post(f"/api/v1/accounts/ledger/{entry_id}/approve/")
    assert ok.status_code == 200
    assert ok.data["verification_status"] == "verified"
    totals = {t["fund"]: t for t in fund_totals()}
    assert totals["general"]["income"] == Decimal(1000)


@pytest.mark.django_db
def test_super_entry_is_verified_immediately(fund):
    sup = _client_for("sup-v@test.local", Role.SUPER_ADMIN)
    resp = sup.post("/api/v1/accounts/ledger/", _payload(), format="json")
    assert resp.data["verification_status"] == "verified"


@pytest.mark.django_db
def test_period_close_blocks_posting(fund):
    PeriodClose.objects.create(year=2026, month=12)
    with pytest.raises(ValueError, match="closed"):
        post_entry(
            fund_code="general", kind="income", amount=Decimal(10),
            category={"bn": "x", "en": "x"}, source_type="manual",
            date=date(2026, 12, 15),
        )
    # Other months still open.
    post_entry(
        fund_code="general", kind="income", amount=Decimal(10),
        category={"bn": "x", "en": "x"}, source_type="manual",
        date=date(2026, 11, 15),
    )
    sup = _client_for("sup-pc@test.local", Role.SUPER_ADMIN)
    resp = sup.post("/api/v1/accounts/periods/", {"year": 2026, "month": 12}, format="json")
    assert resp.status_code in (400, 409)  # duplicate close rejected by unique constraint handling path


@pytest.mark.django_db
def test_voucher_upload_and_fund_crud(fund, tmp_path, settings):
    settings.MEDIA_ROOT = str(tmp_path)
    accountant = _client_for("acc-v@test.local", Role.ACCOUNTANT)
    entry = LedgerEntry.objects.create(
        fund=fund, kind="expense", category_bn="খরচ", category_en="Expense",
        amount=Decimal(500), source_type="manual", date=date(2026, 12, 2),
    )
    upload = SimpleUploadedFile("voucher.pdf", b"%PDF-1.4 fake", content_type="application/pdf")
    resp = accountant.post(
        f"/api/v1/accounts/ledger/{entry.id}/voucher/",
        {"file": upload}, format="multipart",
    )
    assert resp.status_code == 200
    assert resp.data["voucher_url"]
    # Funds: accountant reads, only super creates.
    assert accountant.get("/api/v1/accounts/funds/").status_code == 200
    assert accountant.post(
        "/api/v1/accounts/funds/",
        {"code": "newfund", "name_bn": "নতুন", "name_en": "New"},
        format="json",
    ).status_code == 403
    sup = _client_for("sup-f@test.local", Role.SUPER_ADMIN)
    assert sup.post(
        "/api/v1/accounts/funds/",
        {"code": "newfund", "name_bn": "নতুন", "name_en": "New"},
        format="json",
    ).status_code == 201
