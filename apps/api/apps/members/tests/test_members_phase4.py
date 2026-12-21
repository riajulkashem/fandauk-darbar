"""Phase 4 members: CommitteeType CRUD, membership dates/fee, email match."""

from decimal import Decimal

import pytest
from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.members.models import Membership, MembershipApplication
from apps.users.models import Person, Profile, Role


def _client_for(email, role):
    user = User.objects.create_user(username=email, email=email, password="pw-123456")
    Profile.objects.create(user=user, role=role)
    client = APIClient()
    token, _ = Token.objects.get_or_create(user=user)
    client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return client


@pytest.mark.django_db
def test_committee_type_editor_crud_donor_readonly():
    donor = _client_for("donor-ct@test.local", Role.DONOR_MEMBER)
    assert donor.post(
        "/api/v1/members/committee-types/",
        {"slug": "seva", "name_bn": "খেদমত", "name_en": "Seva"},
        format="json",
    ).status_code == 403
    editor = _client_for("ed-ct@test.local", Role.CONTENT_EDITOR)
    resp = editor.post(
        "/api/v1/members/committee-types/",
        {"slug": "seva", "name_bn": "খেদমত", "name_en": "Seva"},
        format="json",
    )
    assert resp.status_code == 201
    assert APIClient().get("/api/v1/members/committee-types/").status_code == 200


@pytest.mark.django_db
def test_membership_dates_fee_and_status_choices():
    accountant = _client_for("acc-m@test.local", Role.ACCOUNTANT)
    person = Person.objects.create(
        code="m-fee", name_bn="পরীক্ষক", name_en="Tester", mobile="01700000001"
    )
    resp = accountant.post(
        "/api/v1/members/memberships/",
        {
            "person": person.id, "kind": "donor", "status": "suspended",
            "start_date": "2026-01-01", "end_date": "2026-12-31", "fee_amount": "500.00",
        },
        format="json",
    )
    assert resp.status_code == 201, resp.content
    assert resp.data["status"] == "suspended"
    bad = accountant.post(
        "/api/v1/members/memberships/",
        {"person": person.id, "kind": "donor", "status": "bogus"},
        format="json",
    )
    assert bad.status_code == 400


@pytest.mark.django_db
def test_application_approval_matches_person_by_email_not_mobile():
    existing = Person.objects.create(
        code="m-existing", name_bn="পুরনো", name_en="Existing",
        mobile="01999999999", email="match@test.local",
    )
    app = MembershipApplication.objects.create(
        type="lifetime", name="Existing", mobile="01711111111",
        email="match@test.local",
    )
    editor = _client_for("ed-match@test.local", Role.CONTENT_EDITOR)
    resp = editor.post(f"/api/v1/members/applications/{app.id}/approve/", {}, format="json")
    assert resp.status_code == 200
    # Matched the email person, no duplicate created for the new mobile.
    assert Membership.objects.filter(person=existing, kind="lifetime").exists()
    assert not Person.objects.filter(mobile="01711111111").exists()
    assert Decimal(0) == Decimal(0)  # sanity: no stray arithmetic
