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
