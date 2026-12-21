"""Phase 4 auth: donor self-registration + email OTP login + multi-role."""

import pytest
from django.contrib.auth.models import User
from django.core import mail
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.users.models import Person, Profile, Role
from apps.users.permissions import get_all_roles


@pytest.mark.django_db
def test_register_creates_donor_person_and_token():
    client = APIClient()
    resp = client.post(
        "/api/v1/auth/register/",
        {
            "name": "New Donor", "email": "newdonor@test.local",
            "mobile": "01712345678", "password": "Str0ng!Pass99", "village": "Fandauk",
        },
        format="json",
    )
    assert resp.status_code == 200, resp.content
    assert resp.data["token"]
    assert resp.data["user"]["role"] == "donor_member"
    person = Person.objects.get(email="newdonor@test.local")
    assert person.name_en == "New Donor"
    # duplicate email rejected
    dup = client.post(
        "/api/v1/auth/register/",
        {
            "name": "Dup", "email": "newdonor@test.local",
            "mobile": "01712345679", "password": "Str0ng!Pass99",
        },
        format="json",
    )
    assert dup.status_code == 400


@pytest.mark.django_db
def test_otp_login_roundtrip():
    user = User.objects.create_user(
        username="otp@test.local", email="otp@test.local", password="pw-123456"
    )
    Profile.objects.create(user=user, role=Role.DONOR_MEMBER)
    client = APIClient()
    resp = client.post("/api/v1/auth/otp/request/", {"email": "otp@test.local"}, format="json")
    assert resp.status_code == 200
    assert len(mail.outbox) == 1
    import re

    code = re.search(r"\b(\d{6})\b", mail.outbox[0].body).group(1)
    bad = client.post(
        "/api/v1/auth/otp/verify/",
        {"email": "otp@test.local", "code": "000000"},
        format="json",
    )
    assert bad.status_code == 401
    ok = client.post(
        "/api/v1/auth/otp/verify/",
        {"email": "otp@test.local", "code": code},
        format="json",
    )
    assert ok.status_code == 200
    assert ok.data["token"]
    # code is single-use
    again = client.post(
        "/api/v1/auth/otp/verify/",
        {"email": "otp@test.local", "code": code},
        format="json",
    )
    assert again.status_code == 401
    cache.clear()


@pytest.mark.django_db
def test_otp_request_is_enumeration_safe():
    client = APIClient()
    resp = client.post("/api/v1/auth/otp/request/", {"email": "ghost@test.local"}, format="json")
    assert resp.status_code == 200
    assert len(mail.outbox) == 0


@pytest.mark.django_db
def test_multi_role_profile_unions_secondary_roles():
    user = User.objects.create_user(
        username="multi@test.local", email="multi@test.local", password="pw-123456"
    )
    Profile.objects.create(
        user=user, role=Role.ACCOUNTANT, secondary_roles=["content_editor"]
    )
    assert set(get_all_roles(user)) == {"accountant", "content_editor"}
