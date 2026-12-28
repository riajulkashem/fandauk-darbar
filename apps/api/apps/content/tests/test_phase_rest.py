"""Rest-of-audit content: typed leadership/history, revisions, search, public totals."""

import pytest
from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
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
def test_hero_public_read_editor_write():
    # Empty DB: public default is {} (frontend normalizes).
    assert APIClient().get("/api/v1/content/hero/").data == {}
    payload = {
        "title": {"bn": "ফান্দাউক", "en": "Fandauk"},
        "stats": [{"value": 151, "suffix": "+", "label": {"bn": "বছর", "en": "Years"}}],
    }
    # Anonymous and donor writes are blocked; editor write succeeds.
    assert APIClient().patch(
        "/api/v1/content/hero/", payload, format="json",
    ).status_code in (401, 403)
    donor = _client_for("donor-hero@test.local", Role.DONOR_MEMBER)
    assert donor.patch(
        "/api/v1/content/hero/", payload, format="json",
    ).status_code in (401, 403)
    editor = _client_for("ed-hero@test.local", Role.CONTENT_EDITOR)
    resp = editor.patch("/api/v1/content/hero/", payload, format="json")
    assert resp.status_code == 200
    assert resp.data["title"]["en"] == "Fandauk"
    # Non-dict payloads are rejected with 400.
    assert editor.patch(
        "/api/v1/content/hero/", [1, 2], format="json",
    ).status_code == 400
    # Public read now serves the saved document.
    assert APIClient().get("/api/v1/content/hero/").data["stats"][0]["value"] == 151


@pytest.mark.django_db
def test_lineage_public_read_editor_write():
    # Empty DB: public default is {} (frontend falls back to template defaults).
    assert APIClient().get("/api/v1/content/lineage/").data == {}
    payload = {
        "heading": {"bn": "সিলসিলা ও মাশায়েখ", "en": "Lineage & Mashayekh"},
        "shajrah": {"chain": [{"bn": "চেইন ১", "en": "Chain 1"}]},
    }
    assert APIClient().patch(
        "/api/v1/content/lineage/", payload, format="json",
    ).status_code in (401, 403)
    editor = _client_for("ed-lineage@test.local", Role.CONTENT_EDITOR)
    resp = editor.patch("/api/v1/content/lineage/", payload, format="json")
    assert resp.status_code == 200
    assert resp.data["heading"]["en"] == "Lineage & Mashayekh"
    assert editor.patch(
        "/api/v1/content/lineage/", [1, 2], format="json",
    ).status_code == 400
    # Public read now serves the saved document.
    saved = APIClient().get("/api/v1/content/lineage/").data
    assert saved["shajrah"]["chain"][0]["bn"] == "চেইন ১"


@pytest.mark.django_db
def test_leadership_era_write():
    entry = LeadershipEntry.objects.create(
        name_bn="পীর সাহেব", name_en="Pir Sahib",
    )
    editor = _client_for("ed-era@test.local", Role.CONTENT_EDITOR)
    resp = editor.patch(
        f"/api/v1/content/leadership/{entry.pk}/",
        {
            "era_bn": "১৮৪০–১৯১৭", "era_en": "1840–1917",
            "bio_bn": "জীবনী", "bio_en": "Biography",
            "quote_bn": "উক্তি", "quote_en": "Quote",
        },
        format="json",
    )
    assert resp.status_code == 200
    entry.refresh_from_db()
    assert entry.era_en == "1840–1917"
    # Serializer exposes the new fields on public reads.
    row = APIClient().get("/api/v1/content/leadership/").data["results"][0]
    assert row["era_bn"] == "১৮৪০–১৯১৭"
    assert row["quote_en"] == "Quote"


@pytest.mark.django_db
def test_history_section_public_read_editor_write():
    # Empty DB: public default is {} (frontend falls back to template defaults).
    assert APIClient().get("/api/v1/content/history-section/").data == {}
    payload = {"heading": {"bn": "ইতিহাস ও ঐতিহ্য", "en": "History & Heritage"}}
    assert APIClient().patch(
        "/api/v1/content/history-section/", payload, format="json",
    ).status_code in (401, 403)
    editor = _client_for("ed-histsec@test.local", Role.CONTENT_EDITOR)
    resp = editor.patch("/api/v1/content/history-section/", payload, format="json")
    assert resp.status_code == 200
    assert resp.data["heading"]["en"] == "History & Heritage"
    assert editor.patch(
        "/api/v1/content/history-section/", [1, 2], format="json",
    ).status_code == 400
    # Public read now serves the saved document.
    saved = APIClient().get("/api/v1/content/history-section/").data
    assert saved["heading"]["bn"] == "ইতিহাস ও ঐতিহ্য"


@pytest.mark.django_db
def test_gallery_media_public_read_editor_write():
    # Empty DB: public default is {} (frontend falls back to template defaults).
    assert APIClient().get("/api/v1/content/gallery-media/").data == {}
    payload = {
        "booksTab": {"bn": "কিতাব ও প্রকাশনা", "en": "Books & Publications"},
        "books": [
            {
                "title": {"bn": "মালফুজাতে ফান্দাউকী", "en": "Malfuzat-e-Fandauki"},
                "author": {"bn": "খানকাহ প্রকাশনী", "en": "Khanqah Press"},
                "year": "2019",
                "pages": 312,
                "excerpts": [{"bn": ["অনুচ্ছেদ।"], "en": ["An excerpt."]}],
            }
        ],
        "tracks": [
            {"title": {"bn": "বয়ান", "en": "Bayan"}, "desc": {"bn": "নোট", "en": "Note"}, "synth": "muraqaba"}
        ],
    }
    assert APIClient().patch(
        "/api/v1/content/gallery-media/", payload, format="json",
    ).status_code in (401, 403)
    editor = _client_for("ed-galmedia@test.local", Role.CONTENT_EDITOR)
    resp = editor.patch("/api/v1/content/gallery-media/", payload, format="json")
    assert resp.status_code == 200
    assert resp.data["books"][0]["pages"] == 312
    assert resp.data["tracks"][0]["synth"] == "muraqaba"
    assert editor.patch(
        "/api/v1/content/gallery-media/", [1, 2], format="json",
    ).status_code == 400
    saved = APIClient().get("/api/v1/content/gallery-media/").data
    assert saved["booksTab"]["en"] == "Books & Publications"


@pytest.mark.django_db
def test_media_asset_audio_upload_and_serving():
    editor = _client_for("ed-audio@test.local", Role.CONTENT_EDITOR)
    # Minimal ID3-headed MP3 payload passes the signature gate.
    payload = b"ID3" + b"\x00" * 64
    mp3 = SimpleUploadedFile("bayan.mp3", payload, content_type="audio/mpeg")
    resp = editor.post(
        "/api/v1/content/media-assets/",
        {"file": mp3, "title": "Bayan", "guardian_consent": "true"},
        format="multipart",
    )
    assert resp.status_code == 201
    assert resp.data["kind"] == "audio"
    asset_id = resp.data["id"]
    # Public read lists the asset with the gated file URL.
    row = APIClient().get("/api/v1/content/media-assets/").data["results"][0]
    assert row["kind"] == "audio"
    assert row["file_url"] is not None
    # The file view serves it with the audio content type.
    file_resp = APIClient().get(f"/api/v1/content/media-assets/{asset_id}/file/")
    assert file_resp.status_code == 200
    assert file_resp["Content-Type"].startswith("audio/")
    assert file_resp["Accept-Ranges"] == "bytes"
    # Byte ranges (needed by iOS Safari audio) return 206 with the slice.
    part = APIClient().get(
        f"/api/v1/content/media-assets/{asset_id}/file/", HTTP_RANGE="bytes=0-2"
    )
    assert part.status_code == 206
    assert part["Content-Range"] == f"bytes 0-2/{len(payload)}"
    assert int(part["Content-Length"]) == 3
    assert b"".join(part.streaming_content) == b"ID3"
    # Unsatisfiable range -> 416; HEAD gives headers without a body.
    bad_range = APIClient().get(
        f"/api/v1/content/media-assets/{asset_id}/file/", HTTP_RANGE="bytes=999999-"
    )
    assert bad_range.status_code == 416
    head = APIClient().head(f"/api/v1/content/media-assets/{asset_id}/file/")
    assert head.status_code == 200
    assert head["Accept-Ranges"] == "bytes"
    # Non-audio extensions still rejected.
    bad = SimpleUploadedFile("fake.mp3", b"not audio at all", content_type="audio/mpeg")
    assert editor.post(
        "/api/v1/content/media-assets/",
        {"file": bad, "guardian_consent": "true"},
        format="multipart",
    ).status_code == 400


@pytest.mark.django_db
def test_composite_payload_size_and_string_guards():
    editor = _client_for("ed-guard@test.local", Role.CONTENT_EDITOR)
    # Over 256 KB: rejected with 413 (each string stays under the length cap).
    big = {"blob": ["a" * 45000] * 6}
    assert editor.patch(
        "/api/v1/content/hero/", big, format="json",
    ).status_code == 413
    # A single over-long text value: rejected with 400.
    long_text = {"x": "a" * 50001}
    assert editor.patch(
        "/api/v1/content/hero/", long_text, format="json",
    ).status_code == 400
    # Normal documents still save.
    assert editor.patch(
        "/api/v1/content/hero/", {"title": {"bn": "ক", "en": "K"}}, format="json",
    ).status_code == 200


@pytest.mark.django_db
def test_anon_throttle_bypasses_safe_reads(settings):
    from rest_framework.test import APIRequestFactory

    from apps.core.throttling import SafeReadAnonThrottle

    # The throttle class itself lets safe methods through.
    factory = APIRequestFactory()
    assert SafeReadAnonThrottle().allow_request(factory.get("/"), None) is True

    # With the anon rate at 1/hour, several public GETs still succeed
    # (SSR/build page renders issue many reads per view).
    settings.REST_FRAMEWORK = {
        **settings.REST_FRAMEWORK,
        "DEFAULT_THROTTLE_RATES": {
            **settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"],
            "anon": "1/hour",
        },
    }
    for _ in range(3):
        assert APIClient().get("/api/v1/content/notices/").status_code == 200


@pytest.mark.django_db
def test_section_headings_public_read_editor_write():
    # Empty DB: public default is {} (frontend falls back to template defaults).
    assert APIClient().get("/api/v1/content/section-headings/").data == {}
    payload = {
        "institutions": {
            "heading": {"bn": "প্রতিষ্ঠান ও সমাজকল্যাণ", "en": "Institutions & Welfare"},
            "stripStats": [
                {"value": 620, "suffix": "+", "label": {"bn": "তালিবে ইলম", "en": "Students"}}
            ],
        },
        "activities": {"heading": {"bn": "কার্যক্রম", "en": "Activities"}},
        "gallery": {"heading": {"bn": "গ্যালারি", "en": "Gallery"}},
        "notices": {"heading": {"bn": "নোটিশ", "en": "Notices"}},
        "tools": {"heading": {"bn": "টুলস", "en": "Tools"}},
    }
    assert APIClient().patch(
        "/api/v1/content/section-headings/", payload, format="json",
    ).status_code in (401, 403)
    editor = _client_for("ed-sechead@test.local", Role.CONTENT_EDITOR)
    resp = editor.patch("/api/v1/content/section-headings/", payload, format="json")
    assert resp.status_code == 200
    assert resp.data["institutions"]["stripStats"][0]["value"] == 620
    assert editor.patch(
        "/api/v1/content/section-headings/", [1, 2], format="json",
    ).status_code == 400
    saved = APIClient().get("/api/v1/content/section-headings/").data
    assert saved["tools"]["heading"]["bn"] == "টুলস"


@pytest.mark.django_db
def test_membership_and_contact_section_docs():
    for path, doc in (
        (
            "/api/v1/content/membership-section/",
            {
                "heading": {"bn": "সদস্যপদ", "en": "Membership"},
                "duties": [{"bn": "দায়িত্ব", "en": "Duty"}],
            },
        ),
        (
            "/api/v1/content/contact-section/",
            {
                "heading": {"bn": "যোগাযোগ", "en": "Contact"},
                "road": [{"bn": "সড়ক", "en": "Road"}],
            },
        ),
    ):
        assert APIClient().get(path).data == {}
        assert APIClient().patch(path, doc, format="json").status_code in (401, 403)
        editor = _client_for(f"ed-{path.split('/')[-2]}@test.local", Role.CONTENT_EDITOR)
        resp = editor.patch(path, doc, format="json")
        assert resp.status_code == 200
        saved = APIClient().get(path).data
        assert saved["heading"]["en"] in ("Membership", "Contact")


@pytest.mark.django_db
def test_safar_itinerary_write():
    from apps.safar.models import SafarTrip

    trip = SafarTrip.objects.create(
        slug="itinerary-test",
        destination_bn="গন্তব্য", destination_en="Destination",
        status="upcoming",
    )
    editor = _client_for("ed-itin@test.local", Role.CONTENT_EDITOR)
    resp = editor.patch(
        f"/api/v1/safar/trips/{trip.slug}/",
        {
            "itinerary": [
                {"d": {"bn": "১ম দিন", "en": "Day 1"}, "t": {"bn": "রওনা", "en": "Departure"}},
                {"d": {"bn": "২য় দিন", "en": "Day 2"}, "t": {"bn": "হালকা", "en": "Circle"}},
            ]
        },
        format="json",
    )
    assert resp.status_code == 200
    trip.refresh_from_db()
    assert trip.itinerary[0]["d"]["en"] == "Day 1"
    assert len(trip.itinerary) == 2
    # Public read exposes the itinerary.
    row = APIClient().get(f"/api/v1/safar/trips/{trip.slug}/").data
    assert row["itinerary"][1]["t"]["bn"] == "হালকা"


@pytest.mark.django_db
def test_donate_section_public_read_editor_write():
    # Empty DB: public default is {} (frontend falls back to template defaults).
    assert APIClient().get("/api/v1/content/donate-section/").data == {}
    payload = {
        "heading": {"bn": "দান করুন — সদকায়ে জারিয়া", "en": "Donate — Sadaqah Jariyah"},
        "funds": [
            {
                "purpose": "orphanage",
                "fundCode": "orphanage",
                "name": {"bn": "এতিমখানা", "en": "Orphanage"},
                "desc": {"bn": "বিবরণ", "en": "Description"},
                "goal": 1200000,
                "art": "heart",
            }
        ],
        "methods": [
            {"id": "bKash Merchant", "acct": "01819-000111", "label": {"bn": "বিকাশ", "en": "bKash"}}
        ],
    }
    assert APIClient().patch(
        "/api/v1/content/donate-section/", payload, format="json",
    ).status_code in (401, 403)
    editor = _client_for("ed-donatesec@test.local", Role.CONTENT_EDITOR)
    resp = editor.patch("/api/v1/content/donate-section/", payload, format="json")
    assert resp.status_code == 200
    assert resp.data["funds"][0]["goal"] == 1200000
    assert resp.data["methods"][0]["acct"] == "01819-000111"
    assert editor.patch(
        "/api/v1/content/donate-section/", [1, 2], format="json",
    ).status_code == 400
    # Public read now serves the saved document.
    saved = APIClient().get("/api/v1/content/donate-section/").data
    assert saved["heading"]["en"] == "Donate — Sadaqah Jariyah"
    assert saved["funds"][0]["fundCode"] == "orphanage"


@pytest.mark.django_db
def test_mahfil_section_public_read_editor_write():
    # Empty DB: public default is {} (frontend falls back to template defaults).
    assert APIClient().get("/api/v1/content/mahfil-section/").data == {}
    payload = {
        "heading": {"bn": "মাহফিল ক্যালেন্ডার ও বুকিং", "en": "Mahfil Calendar & Booking"},
        "nextChip": {"bn": "পরবর্তী বড় আয়োজন", "en": "Next Major Gathering"},
    }
    assert APIClient().patch(
        "/api/v1/content/mahfil-section/", payload, format="json",
    ).status_code in (401, 403)
    editor = _client_for("ed-mahfilsec@test.local", Role.CONTENT_EDITOR)
    resp = editor.patch("/api/v1/content/mahfil-section/", payload, format="json")
    assert resp.status_code == 200
    assert resp.data["nextChip"]["en"] == "Next Major Gathering"
    assert editor.patch(
        "/api/v1/content/mahfil-section/", [1, 2], format="json",
    ).status_code == 400
    # Public read now serves the saved document.
    saved = APIClient().get("/api/v1/content/mahfil-section/").data
    assert saved["heading"]["bn"] == "মাহফিল ক্যালেন্ডার ও বুকিং"


@pytest.mark.django_db
def test_mahfil_row_stores_bilingual_description():
    from apps.mahfil.models import Mahfil

    mahfil = Mahfil.objects.create(
        code="m-desc-test", title_bn="মাহফিল", title_en="Mahfil",
        type=Mahfil.Type.MONTHLY, district_code="brahmanbaria",
        district_bn="ব্রাহ্মণবাড়িয়া", district_en="Brahmanbaria",
        date="2027-01-15", venue_bn="খানকাহ", venue_en="Khanqah",
        desc_bn="তিন সেশনের বয়ান।", desc_en="Three bayan sessions.",
    )
    # Detail routes are code-based, not pk-based.
    editor = _client_for("ed-mahfil-desc@test.local", Role.CONTENT_EDITOR)
    resp = editor.patch(
        "/api/v1/mahfil/mahfils/m-desc-test/",
        {"desc_en": "Updated sessions."}, format="json",
    )
    assert resp.status_code == 200
    mahfil.refresh_from_db()
    assert mahfil.desc_bn == "তিন সেশনের বয়ান।"
    assert mahfil.desc_en == "Updated sessions."
    # Public read exposes the description fields.
    row = APIClient().get("/api/v1/mahfil/mahfils/m-desc-test/").data
    assert row["desc_bn"] == "তিন সেশনের বয়ান।"


@pytest.mark.django_db
def test_history_entry_row_patch_verifies_orders_and_sanitizes():
    entry = HistoryEntry.objects.create(
        date_label_bn="১৯৫৯", date_label_en="1959",
        title_bn="প্রতিষ্ঠা", title_en="Founded",
    )
    editor = _client_for("ed-hist-row@test.local", Role.CONTENT_EDITOR)
    resp = editor.patch(
        f"/api/v1/content/history-entries/{entry.pk}/",
        {
            "verify": True, "sort_order": 3,
            "body_bn": "<p>লেখা</p><script>alert(1)</script>",
        },
        format="json",
    )
    assert resp.status_code == 200
    entry.refresh_from_db()
    assert entry.verify is True
    assert entry.sort_order == 3
    # Rich text keeps the editor subset and drops everything else.
    assert entry.body_bn == "<p>লেখা</p>alert(1)"
    # Public read exposes the row fields.
    row = APIClient().get(f"/api/v1/content/history-entries/{entry.pk}/").data
    assert row["verify"] is True


@pytest.mark.django_db
def test_public_totals_gated_by_setting():
    SiteSetting.objects.update_or_create(key="publish_totals", defaults={"value": False})
    off = APIClient().get("/api/v1/content/public-totals/")
    assert off.data == {"publishTotals": False, "funds": []}
    SiteSetting.objects.update_or_create(key="publish_totals", defaults={"value": True})
    on = APIClient().get("/api/v1/content/public-totals/")
    assert on.data["publishTotals"] is True
    assert isinstance(on.data["funds"], list)
