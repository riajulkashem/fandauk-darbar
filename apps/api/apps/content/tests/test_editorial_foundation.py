"""Phase 1 editorial foundation: draft gating, Article kinds, media
library consent gating, rich-text image sanitization."""

from datetime import timedelta

import pytest
from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.content.models import Article, MediaAsset, Page
from apps.content.serializers import clean_rich_text
from apps.users.models import Profile, Role

PNG_BYTES = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\x01\x00\x00\x00\x01"
    b"\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\x00IEND\xaeB`\x82"
)


def _client_for(email: str, role: str) -> APIClient:
    user = User.objects.create_user(username=email, email=email, password="pw-123456")
    Profile.objects.create(user=user, role=role)
    c = APIClient()
    token, _ = Token.objects.get_or_create(user=user)
    c.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return c


def _page(slug="p1", status="published", **kw):
    return Page.objects.create(
        slug=slug, title_bn="শিরোনাম", title_en="Title",
        body_bn="লেখা", body_en="Body", status=status, **kw,
    )


def _article(slug="a1", kind="notice", status="published", **kw):
    return Article.objects.create(
        slug=slug, kind=kind, status=status, category="general",
        title_bn="শিরোনাম", title_en="Title",
        body_bn="লেখা", body_en="Body",
        date_label_bn="১ জানুয়ারি ২০২৬", date_label_en="1 January 2026",
        **kw,
    )


@pytest.mark.django_db
def test_page_drafts_hidden_from_public_but_visible_to_editor():
    _page("pub-page", "published")
    _page("draft-page", "draft")
    anon = APIClient()
    slugs = {p["slug"] for p in anon.get("/api/v1/content/pages/").data["results"]}
    assert slugs == {"pub-page"}
    assert anon.get("/api/v1/content/pages/draft-page/").status_code == 404
    editor = _client_for("ed@example.com", Role.CONTENT_EDITOR)
    slugs = {p["slug"] for p in editor.get("/api/v1/content/pages/").data["results"]}
    assert slugs == {"pub-page", "draft-page"}


@pytest.mark.django_db
def test_scheduled_and_expired_articles_hidden_publicly():
    now = timezone.now()
    _article("live", published_at=now - timedelta(days=1))
    _article("future", published_at=now + timedelta(days=1))
    _article("expired", published_at=now - timedelta(days=2), expires_at=now - timedelta(days=1))
    _article("drafty", status="draft")
    anon = APIClient()
    slugs = {a["slug"] for a in anon.get("/api/v1/content/articles/").data["results"]}
    assert slugs == {"live"}


@pytest.mark.django_db
def test_notices_alias_only_returns_notice_kind_and_blog_filter():
    _article("n1", kind="notice")
    _article("b1", kind="blog")
    anon = APIClient()
    notice_slugs = {a["slug"] for a in anon.get("/api/v1/content/notices/").data["results"]}
    assert notice_slugs == {"n1"}
    blog_slugs = {
        a["slug"]
        for a in anon.get("/api/v1/content/articles/?kind=blog").data["results"]
    }
    assert blog_slugs == {"b1"}
    # Backward-compatible detail route still resolves notice slugs.
    assert anon.get("/api/v1/content/notices/n1/").status_code == 200
    assert anon.get("/api/v1/content/notices/b1/").status_code == 404


@pytest.mark.django_db
def test_article_create_via_notices_alias_defaults_kind_notice():
    editor = _client_for("ed2@example.com", Role.CONTENT_EDITOR)
    resp = editor.post(
        "/api/v1/content/notices/",
        {
            "slug": "alias-created", "category": "general",
            "title_bn": "শিরোনাম", "title_en": "Title",
            "body_bn": "লেখা", "body_en": "Body",
            "date_label_bn": "১ জানুয়ারি ২০২৬", "date_label_en": "1 January 2026",
            "status": "published",
        },
        format="json",
    )
    assert resp.status_code == 201
    assert resp.data["kind"] == "notice"
    assert resp.data["status"] == "published"


@pytest.mark.django_db
def test_tag_slugs_auto_create_tags():
    editor = _client_for("ed3@example.com", Role.CONTENT_EDITOR)
    resp = editor.post(
        "/api/v1/content/articles/",
        {
            "slug": "tagged", "kind": "blog", "category": "general",
            "title_bn": "শিরোনাম", "title_en": "Title",
            "body_bn": "লেখা", "body_en": "Body",
            "date_label_bn": "১ জানুয়ারি ২০২৬", "date_label_en": "1 January 2026",
            "status": "published", "tag_slugs": ["winter", "relief"],
        },
        format="json",
    )
    assert resp.status_code == 201
    assert {t["slug"] for t in resp.data["tags"]} == {"winter", "relief"}


@pytest.mark.django_db
def test_media_asset_upload_and_consent_gating(tmp_path, settings):
    settings.MEDIA_ROOT = tmp_path
    editor = _client_for("ed4@example.com", Role.CONTENT_EDITOR)
    upload = SimpleUploadedFile("cover.png", PNG_BYTES, content_type="image/png")
    resp = editor.post(
        "/api/v1/content/media-assets/",
        {"file": upload, "alt_bn": "ছবি", "alt_en": "Photo", "guardian_consent": "false"},
        format="multipart",
    )
    assert resp.status_code == 201
    asset_id = resp.data["id"]
    # Unconsented: hidden from public list + file 404 for anon, 200 for editor.
    anon = APIClient()
    assert anon.get("/api/v1/content/media-assets/").data["results"] == []
    assert anon.get(f"/api/v1/content/media-assets/{asset_id}/file/").status_code == 404
    assert editor.get(f"/api/v1/content/media-assets/{asset_id}/file/").status_code == 200
    # Non-image uploads are rejected.
    bad = editor.post(
        "/api/v1/content/media-assets/",
        {"file": SimpleUploadedFile("x.txt", b"hello", content_type="text/plain")},
        format="multipart",
    )
    assert bad.status_code == 400


@pytest.mark.django_db
def test_page_cover_url_hidden_until_consent(tmp_path, settings):
    settings.MEDIA_ROOT = tmp_path
    asset = MediaAsset.objects.create(
        title="cover",
        file=SimpleUploadedFile("c.png", PNG_BYTES, content_type="image/png"),
        guardian_consent=False,
    )
    _page("covered", "published", cover_image=asset)
    anon = APIClient()
    row = anon.get("/api/v1/content/pages/covered/").data
    assert row["cover_image"] == asset.id
    assert row["cover_url"] is None
    asset.guardian_consent = True
    asset.save(update_fields=["guardian_consent"])
    row = anon.get("/api/v1/content/pages/covered/").data
    assert row["cover_url"] and row["cover_url"].endswith(f"/media-assets/{asset.id}/file/")


def test_rich_text_keeps_images_and_tables_strips_scripts():
    html = (
        '<p>Text <strong>bold</strong></p>'
        '<img src="https://example.com/a.jpg" alt="Photo" onerror="alert(1)">'
        "<table><tr><td colspan=\"2\">cell</td></tr></table>"
        '<script>alert(1)</script>'
        '<img src="javascript:alert(1)" alt="evil">'
    )
    cleaned = clean_rich_text(html)
    assert "<img" in cleaned and 'alt="Photo"' in cleaned
    assert "<table>" in cleaned and "cell" in cleaned
    assert "<script" not in cleaned
    assert "onerror" not in cleaned
    assert "javascript:" not in cleaned
