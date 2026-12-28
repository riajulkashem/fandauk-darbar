"""Safar Phase 2: derived counts, registration->participant, pay flow."""

from decimal import Decimal

import pytest
from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.donations.models import Donation
from apps.safar.models import SafarParticipant, SafarRegistration, SafarTrip
from apps.users.models import Person, Profile, Role


def _client_for(email, role, person=None):
    user = User.objects.create_user(username=email, email=email, password="pw-123456")
    Profile.objects.create(user=user, role=role, person=person)
    client = APIClient()
    token, _ = Token.objects.get_or_create(user=user)
    client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return client


@pytest.mark.django_db
def test_trip_counts_are_derived_from_participants():
    # The stored registered_count/collected columns were removed
    # (safar/0007): the API derives both from participant rows only.
    trip = SafarTrip.objects.create(
        slug="mushapur-2026", destination_bn="মুছাপুর", destination_en="Mushapur",
        status="upcoming",
        cost_amount=Decimal(4500), capacity=52,
    )
    person = Person.objects.create(
        code="sf-p1", name_bn="ক", name_en="A", mobile="01700000001"
    )
    SafarParticipant.objects.create(trip=trip, person=person, due=Decimal(4500), paid=Decimal(2000))
    resp = APIClient().get(f"/api/v1/safar/trips/{trip.slug}/")
    assert resp.status_code == 200
    assert resp.data["registered_count"] == 1  # derived, not the stale stored 999
    assert resp.data["collected"] == "2000.00"
    assert resp.data["cost_amount"] == "4500.00"
    assert resp.data["capacity"] == 52


@pytest.mark.django_db
def test_registration_approval_creates_participant_and_emails():
    trip = SafarTrip.objects.create(
        slug="sylhet-2026", destination_bn="সিলেট", destination_en="Sylhet",
        status="upcoming", cost_amount=Decimal(3000),
    )
    reg = SafarRegistration.objects.create(
        trip=trip, name="Traveller", mobile="01722222222", email="trav@test.local",
    )
    editor = _client_for("ed-sf@test.local", Role.CONTENT_EDITOR)
    resp = editor.post(f"/api/v1/safar/registrations/{reg.id}/approve/", {}, format="json")
    assert resp.status_code == 200
    participant = SafarParticipant.objects.get(trip=trip)
    assert participant.person.name_en == "Traveller"
    assert participant.due == Decimal(3000)
    from django.core import mail

    assert any(m.to == ["trav@test.local"] for m in mail.outbox)


@pytest.mark.django_db
def test_donor_can_start_payment_for_own_balance():
    trip = SafarTrip.objects.create(
        slug="cox-2026", destination_bn="কক্সবাজার", destination_en="Cox",
        status="upcoming", cost_amount=Decimal(5000),
    )
    person = Person.objects.create(
        code="sf-p2", name_bn="খ", name_en="B", mobile="01733333333"
    )
    participant = SafarParticipant.objects.create(
        trip=trip, person=person, due=Decimal(5000), paid=Decimal(1000)
    )
    donor = _client_for("donor-sf@test.local", Role.DONOR_MEMBER, person=person)
    resp = donor.post(
        f"/api/v1/safar/trips/{trip.slug}/participants/{participant.id}/pay/", {}, format="json"
    )
    assert resp.status_code == 201, resp.content
    donation = Donation.objects.get(pk=resp.data["donation_id"])
    assert donation.purpose == "safar"
    assert donation.amount == Decimal(4000)
    assert donation.safar_trip == trip
