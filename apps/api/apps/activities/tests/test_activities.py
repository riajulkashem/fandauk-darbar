"""Activities: typed fields + draft gating (public sees published only)."""

import pytest
from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.activities.models import Activity
from apps.users.models import Profile, Role


def _client_for(email, role):
    user = User.objects.create_user(username=email, email=email, password="pw-123456")
    Profile.objects.create(user=user, role=role)
    client = APIClient()
    token, _ = Token.objects.get_or_create(user=user)
    client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return client


@pytest.mark.django_db
def test_activity_draft_hidden_from_public():
    Activity.objects.create(
        code="pub-act", category="darbar", title_bn="প্রকাশিত", title_en="Published",
        status="published",
    )
    Activity.objects.create(
        code="draft-act", category="darbar", title_bn="খসড়া", title_en="Draft",
        status="draft",
    )
    anon = APIClient()
    codes = {a["code"] for a in anon.get("/api/v1/activities/activities/").data["results"]}
    assert codes == {"pub-act"}
    editor = _client_for("ed-act@test.local", Role.CONTENT_EDITOR)
    codes = {a["code"] for a in editor.get("/api/v1/activities/activities/").data["results"]}
    assert codes == {"pub-act", "draft-act"}


@pytest.mark.django_db
def test_activity_typed_fields_roundtrip():
    editor = _client_for("ed-act2@test.local", Role.CONTENT_EDITOR)
    resp = editor.post(
        "/api/v1/activities/activities/",
        {
            "code": "typed-act", "category": "village",
            "title_bn": "সভা", "title_en": "Meeting",
            "status": "published", "date": "2026-12-20",
            "description_bn": "বিবরণ", "description_en": "Details",
        },
        format="json",
    )
    assert resp.status_code == 201
    assert resp.data["date"] == "2026-12-20"
    assert resp.data["description_en"] == "Details"
