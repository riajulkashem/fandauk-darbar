"""InstitutionViewSet regression tests.

Regression: get_authenticators() accessed self.action before DRF's
ViewSetMixin set it, 500-ing every institutions request. Also pins:
public reads open, finance is finance-role only, editors can write.
"""

import pytest
from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.institutions.models import Institution
from apps.users.models import Profile, Role


@pytest.fixture
def institution(db):
    return Institution.objects.create(
        slug="hafizi-madrasa", name_bn="হাফিজিয়া মাদ্রাসা", name_en="Hafizi Madrasa"
    )


def _client(email, role):
    user = User.objects.create_user(username=email, email=email, password="test12345")
    Profile.objects.create(user=user, role=role)
    client = APIClient()
    token = Token.objects.create(user=user)
    client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return client


@pytest.mark.django_db
def test_list_is_public(institution):
    resp = APIClient().get("/api/v1/institutions/institutions/")
    assert resp.status_code == 200
    assert resp.data["results"][0]["slug"] == "hafizi-madrasa"


@pytest.mark.django_db
def test_finance_requires_finance_role(institution):
    assert APIClient().get("/api/v1/institutions/institutions/hafizi-madrasa/finance/").status_code in (401, 403)
    editor = _client("ed@test.local", Role.CONTENT_EDITOR)
    assert editor.get("/api/v1/institutions/institutions/hafizi-madrasa/finance/").status_code in (401, 403)
    accountant = _client("acc@test.local", Role.ACCOUNTANT)
    assert accountant.get("/api/v1/institutions/institutions/hafizi-madrasa/finance/").status_code == 200


@pytest.mark.django_db
def test_editor_can_create(institution):
    editor = _client("ed2@test.local", Role.CONTENT_EDITOR)
    resp = editor.post(
        "/api/v1/institutions/institutions/",
        {"slug": "alia-madrasa", "name_bn": "আলিয়া মাদ্রাসা", "name_en": "Alia Madrasa"},
        format="json",
    )
    assert resp.status_code == 201, resp.content
