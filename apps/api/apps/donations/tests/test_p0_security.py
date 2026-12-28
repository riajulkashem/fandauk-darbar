"""P0 security & financial integrity regression tests for donations."""

from decimal import Decimal

import pytest
from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.accounts.models import Fund, LedgerEntry
from apps.core.models import AuditLog
from apps.donations import shurjopay
from apps.donations.models import Donation, PaymentTransaction, Receipt
from apps.donations.services import verify_donation
from apps.users.models import Person, Profile, Role


def _make_user(email: str, role: str, person: Person | None = None) -> User:
    user = User.objects.create_user(username=email, email=email, password="pw-123456")
    Profile.objects.create(user=user, role=role, person=person)
    return user


def _client_for(user: User) -> APIClient:
    c = APIClient()
    token, _ = Token.objects.get_or_create(user=user)
    c.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return c


@pytest.mark.django_db
class TestDonationCreatePersonCode:
    def test_anonymous_cannot_attach_person_code(self):
        Person.objects.create(code="donor-a", name_en="Donor A", name_bn="দাতা ক")
        resp = APIClient().post(
            "/api/v1/donations/donations/",
            {
                "purpose": "general",
                "amount": "500.00",
                "anonymous": False,
                "name": "Eve",
                "person_code": "donor-a",
            },
            format="json",
        )
        assert resp.status_code == 201, resp.content
        donation = Donation.objects.get(pk=resp.data["id"])
        assert donation.person is None

    def test_donor_b_supplying_donor_a_code_is_linked_to_b(self):
        person_a = Person.objects.create(code="donor-a", name_en="Donor A", name_bn="দাতা ক")
        person_b = Person.objects.create(code="donor-b", name_en="Donor B", name_bn="দাতা খ")
        donor_b = _make_user("b@example.com", Role.DONOR_MEMBER, person=person_b)
        resp = _client_for(donor_b).post(
            "/api/v1/donations/donations/",
            {
                "purpose": "general",
                "amount": "750.00",
                "anonymous": False,
                "name": "Donor B",
                "person_code": person_a.code,
            },
            format="json",
        )
        assert resp.status_code == 201, resp.content
        donation = Donation.objects.get(pk=resp.data["id"])
        assert donation.person_id == person_b.id

    def test_accountant_may_link_person_code(self):
        person_a = Person.objects.create(code="donor-a", name_en="Donor A", name_bn="দাতা ক")
        accountant = _make_user("acc@example.com", Role.ACCOUNTANT)
        resp = _client_for(accountant).post(
            "/api/v1/donations/donations/",
            {
                "purpose": "general",
                "amount": "1000.00",
                "anonymous": False,
                "name": "Donor A",
                "person_code": person_a.code,
            },
            format="json",
        )
        assert resp.status_code == 201, resp.content
        donation = Donation.objects.get(pk=resp.data["id"])
        assert donation.person_id == person_a.id


@pytest.mark.django_db
class TestLateFailureOnVerifiedDonation:
    def _verified_donation(self, provider=PaymentTransaction.Provider.SHURJOPAY, sp_id="sp-late-1"):
        Fund.objects.get_or_create(
            code="general", defaults={"name_bn": "সাধারণ", "name_en": "General"}
        )
        d = Donation.objects.create(
            purpose="general",
            amount=Decimal("1000.00"),
            status="pending",
            transaction_ref="TXN-LATE-1",
            date="2026-12-20",
            donor_name_en="Donor",
        )
        PaymentTransaction.objects.create(
            donation=d, provider=provider, provider_txn_id=sp_id
        )
        verify_donation(d, success=True)
        d.refresh_from_db()
        assert d.status == Donation.Status.VERIFIED
        return d

    def _mock_shurjopay_failure(self, settings, monkeypatch):
        settings.SHURJOPAY_USERNAME = "sp_sandbox"
        settings.SHURJOPAY_PASSWORD = "pw"
        settings.SITE_FRONTEND_URL = "http://localhost:3000"
        monkeypatch.setattr(
            shurjopay,
            "verify_order",
            lambda sp_order_id: {
                "order_id": sp_order_id,
                "sp_code": "1002",
                "transaction_status": "Cancelled",
                "amount": "1000.00",
            },
        )

    def test_callback_late_failure_returns_302_and_keeps_verified(self, settings, monkeypatch):
        d = self._verified_donation()
        self._mock_shurjopay_failure(settings, monkeypatch)
        receipts_before = Receipt.objects.count()
        ledger_before = LedgerEntry.objects.count()

        resp = APIClient().get(
            f"/api/v1/donations/callback/?ref={d.transaction_ref}&order_id=sp-late-1"
        )
        assert resp.status_code == 302
        assert "/donate/result?order=" in resp["Location"]

        d.refresh_from_db()
        assert d.status == Donation.Status.VERIFIED
        assert Receipt.objects.count() == receipts_before
        assert LedgerEntry.objects.count() == ledger_before
        assert AuditLog.objects.filter(action_en__icontains="late failure signal ignored").exists()

    def test_ipn_late_failure_returns_200_and_keeps_verified(self, settings, monkeypatch):
        d = self._verified_donation()
        self._mock_shurjopay_failure(settings, monkeypatch)
        receipts_before = Receipt.objects.count()
        ledger_before = LedgerEntry.objects.count()

        resp = APIClient().post(
            "/api/v1/donations/ipn/",
            {"ref": d.transaction_ref, "order_id": "sp-late-1"},
            format="json",
        )
        assert resp.status_code == 200
        assert resp.data["status"] == Donation.Status.VERIFIED

        d.refresh_from_db()
        assert d.status == Donation.Status.VERIFIED
        assert Receipt.objects.count() == receipts_before
        assert LedgerEntry.objects.count() == ledger_before
        assert AuditLog.objects.filter(action_en__icontains="late failure signal ignored").exists()

    def test_mock_complete_late_failure_returns_409_and_keeps_verified(self, settings):
        settings.DEBUG = True
        settings.SHURJOPAY_USERNAME = ""
        settings.SHURJOPAY_PASSWORD = ""
        settings.ENABLE_MOCK_GATEWAY = True
        d = self._verified_donation(
            provider=PaymentTransaction.Provider.MOCK, sp_id="TXN-LATE-1"
        )
        receipts_before = Receipt.objects.count()
        ledger_before = LedgerEntry.objects.count()

        resp = APIClient().post(
            "/api/v1/donations/donations/mock-complete/",
            {"ref": d.transaction_ref, "outcome": "failed"},
            format="json",
        )
        assert resp.status_code == 409

        d.refresh_from_db()
        assert d.status == Donation.Status.VERIFIED
        assert Receipt.objects.count() == receipts_before
        assert LedgerEntry.objects.count() == ledger_before
        assert AuditLog.objects.filter(action_en__icontains="late failure signal ignored").exists()
