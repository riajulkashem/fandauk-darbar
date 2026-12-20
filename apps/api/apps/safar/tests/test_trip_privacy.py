"""P0 privacy tests for SafarTripViewSet list and retrieve."""

from decimal import Decimal

import pytest
from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.safar.models import SafarExpense, SafarParticipant, SafarTrip
from apps.users.models import Person, Profile, Role


def _make_user(email: str, role: str, person: Person | None = None) -> User:
    user = User.objects.create_user(username=email, email=email, password="pw-123456")
    Profile.objects.create(user=user, role=role, person=person)
    return user


def _client_for(user: User | None) -> APIClient:
    c = APIClient()
    if user is not None:
        token, _ = Token.objects.get_or_create(user=user)
        c.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return c


@pytest.fixture
def trip_data(db):
    person_a = Person.objects.create(code="safar-a", name_en="Donor A", name_bn="দাতা ক")
    person_b = Person.objects.create(code="safar-b", name_en="Donor B", name_bn="দাতা খ")
    trip = SafarTrip.objects.create(
        slug="trip-privacy-test",
        destination_bn="সফর",
        destination_en="Safar",
        status="upcoming",
    )
    SafarParticipant.objects.create(
        trip=trip, person=person_a, due=Decimal("5000.00"), paid=Decimal("2000.00")
    )
    SafarParticipant.objects.create(
        trip=trip, person=person_b, due=Decimal("5000.00"), paid=Decimal("5000.00")
    )
    SafarExpense.objects.create(
        trip=trip,
        label_bn="বাস",
        label_en="Bus",
        amount=Decimal("12000.00"),
    )
    return trip, person_a, person_b


@pytest.mark.django_db
@pytest.mark.parametrize("endpoint", ["list", "retrieve"])
@pytest.mark.parametrize(
    "role_kind,expected_participants,expected_expenses",
    [
        ("anon", [], 0),
        ("donor_a", ["safar-a"], 0),
        ("donor_b", ["safar-b"], 0),
        ("editor", [], 0),
        ("accountant", ["safar-a", "safar-b"], 1),
        ("super_admin", ["safar-a", "safar-b"], 1),
    ],
)
def test_safar_trip_role_visibility(
    trip_data, endpoint, role_kind, expected_participants, expected_expenses
):
    trip, person_a, person_b = trip_data
    users = {
        "anon": None,
        "donor_a": _make_user("da@example.com", Role.DONOR_MEMBER, person_a),
        "donor_b": _make_user("db@example.com", Role.DONOR_MEMBER, person_b),
        "editor": _make_user("ed@example.com", Role.CONTENT_EDITOR),
        "accountant": _make_user("acc@example.com", Role.ACCOUNTANT),
        "super_admin": _make_user("sa@example.com", Role.SUPER_ADMIN),
    }
    client = _client_for(users[role_kind])
    url = (
        "/api/v1/safar/trips/"
        if endpoint == "list"
        else f"/api/v1/safar/trips/{trip.slug}/"
    )
    resp = client.get(url)
    assert resp.status_code == 200, resp.content
    row = (
        resp.data.get("results", resp.data)[0]
        if endpoint == "list"
        else resp.data
    )
    got_codes = sorted(p["person_code"] for p in row["participants"])
    assert got_codes == expected_participants
    assert len(row["expenses"]) == expected_expenses
