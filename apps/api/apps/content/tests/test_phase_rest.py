"""Rest-of-audit content: typed leadership/history, revisions, search, public totals."""

import pytest
from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.content.models import (
    Article,
    ContentRevision,
    HistoryEntry,
    LeadershipEntry,
    Page,
)
from apps.core.models import SiteSetting
from apps.users.models import Profile, Role


def _client_for(email, role):
    user = User.objects.create_user(username=email, email=email, password="pw-123456")
    Profile.objects.create(user=user, role=role)
    client = APIClient()
    token, _ = Token.objects.get_or_create(user=user)
    client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return client


@pytest.mark.django_db
def test_leadership_and_history_endpoints_public_read_editor_write():
    LeadershipEntry.objects.create(
        name_bn="পীর সাহেব", name_en="Pir Sahib", role_bn="পীর", role_en="Pir"
    )
    HistoryEntry.objects.create(
        date_label_bn="১৯৫৯", date_label_en="1959",
        title_bn="প্রতিষ্ঠা", title_en="Founded",
    )
    anon = APIClient()
    assert anon.get("/api/v1/content/leadership/").data["results"][0]["name_en"] == "Pir Sahib"
    assert anon.get("/api/v1/content/history-entries/").data["results"][0]["title_en"] == "Founded"
    assert anon.post(
        "/api/v1/content/leadership/",
        {"name_bn": "x", "name_en": "x"}, format="json",
    ).status_code in (401, 403)
    editor = _client_for("ed-lh@test.local", Role.CONTENT_EDITOR)
    assert editor.post(
        "/api/v1/content/leadership/",
        {"name_bn": "নতুন", "name_en": "New"},
        format="json",
    ).status_code == 201


@pytest.mark.django_db
def test_page_update_snapshots_revision():
    Page.objects.create(
        slug="rev-page", title_bn="আগের", title_en="Before",
        body_bn="old", body_en="old", status="published",
    )
    editor = _client_for("ed-rev@test.local", Role.CONTENT_EDITOR)
    resp = editor.patch(
        "/api/v1/content/pages/rev-page/",
        {"title_bn": "নতুন", "title_en": "After"},
        format="json",
    )
    assert resp.status_code == 200
    revision = ContentRevision.objects.get(object_slug="rev-page")
    assert revision.snapshot["title_en"] == "Before"
    # Revisions list is editor-only.
    listing = editor.get("/api/v1/content/pages/rev-page/revisions/")
    assert listing.status_code == 200 and len(listing.data) == 1
    assert APIClient().get("/api/v1/content/pages/rev-page/revisions/").status_code == 403


@pytest.mark.django_db
def test_search_groups_results_and_respects_draft_gating():
    Page.objects.create(
        slug="searchable-page", title_bn="খুঁজুন শিরোনাম", title_en="Searchable title",
        body_bn="x", body_en="x", status="published",
    )
    Page.objects.create(
        slug="searchable-draft", title_bn="খুঁজুন খসড়া", title_en="Searchable draft",
        body_bn="x", body_en="x", status="draft",
    )
    Article.objects.create(
        slug="searchable-blog", kind="blog", status="published", category="general",
        title_bn="ব্লগ শিরোনাম", title_en="Searchable blog",
        body_bn="x", body_en="x", date_label_bn="১ জানুয়ারি ২০২৬", date_label_en="1 Jan 2026",
    )
    resp = APIClient().get("/api/v1/content/search/?q=Searchable")
    assert resp.status_code == 200
    by_slug = {r["slug"]: r for r in resp.data["results"]}
    assert by_slug["searchable-page"]["type"] == "page"
    assert by_slug["searchable-page"]["url"] == "/searchable-page"
    assert by_slug["searchable-blog"]["url"] == "/blog/searchable-blog"
    assert "searchable-draft" not in by_slug
    assert APIClient().get("/api/v1/content/search/?q=a").data["results"] == []


@pytest.mark.django_db
def test_public_totals_gated_by_setting():
    SiteSetting.objects.update_or_create(key="publish_totals", defaults={"value": False})
    off = APIClient().get("/api/v1/content/public-totals/")
    assert off.data == {"publishTotals": False, "funds": []}
    SiteSetting.objects.update_or_create(key="publish_totals", defaults={"value": True})
    on = APIClient().get("/api/v1/content/public-totals/")
    assert on.data["publishTotals"] is True
    assert isinstance(on.data["funds"], list)
