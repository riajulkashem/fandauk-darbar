"""DB-backed districts/dhikrs/duas: published-only public reads, super writes."""

import pytest
from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.islamic_tools.models import District, Dua
from apps.users.models import Profile, Role


def _client_for(email, role):
    user = User.objects.create_user(username=email, email=email, password="pw-123456")
    Profile.objects.create(user=user, role=role)
    client = APIClient()
    token, _ = Token.objects.get_or_create(user=user)
    client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return client


@pytest.mark.django_db
def test_districts_fall_back_to_static_list_when_db_empty():
    resp = APIClient().get("/api/v1/islamic-tools/districts/")
    assert resp.status_code == 200
    assert len(resp.data) >= 64  # hard-coded fallback list


@pytest.mark.django_db
def test_districts_serve_db_rows_when_seeded():
    District.objects.create(
        code="brahmanbaria", name_bn="ব্রাহ্মণবাড়িয়া", name_en="Brahmanbaria",
        latitude=23.96, longitude=91.11,
    )
    resp = APIClient().get("/api/v1/islamic-tools/districts/")
    assert resp.data[0]["id"] == "brahmanbaria"
    assert resp.data[0]["name"] == {"bn": "ব্রাহ্মণবাড়িয়া", "en": "Brahmanbaria"}


@pytest.mark.django_db
def test_duas_only_published_and_super_can_create():
    Dua.objects.create(
        arabic="دعاء", title_bn="প্রকাশিত দোয়া", title_en="Published dua",
        is_published=True,
    )
    Dua.objects.create(
        arabic="دعاء", title_bn="খসড়া দোয়া", title_en="Draft dua",
        is_published=False,
    )
    resp = APIClient().get("/api/v1/islamic-tools/duas/")
    titles = {d["title_en"] for d in resp.data}
    assert titles == {"Published dua"}

    editor = _client_for("ed-dua@test.local", Role.CONTENT_EDITOR)
    assert editor.post(
        "/api/v1/islamic-tools/duas-db/",
        {"arabic": "x", "title_bn": "a", "title_en": "a"},
        format="json",
    ).status_code == 403
    sup = _client_for("sup-dua@test.local", Role.SUPER_ADMIN)
    created = sup.post(
        "/api/v1/islamic-tools/duas-db/",
        {"arabic": "x", "title_bn": "নতুন", "title_en": "New", "is_published": True},
        format="json",
    )
    assert created.status_code == 201
