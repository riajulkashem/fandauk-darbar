"""Composite document contract validation (apps.content.schemas).

Locks two invariants:
1. The shipped editorial baseline always validates — baseline and
   schema can never drift apart.
2. Type violations, unknown keys and off-contract values are rejected
   with a 400 that names the offending path — a CMS save can no longer
   persist arbitrary garbage (the phantom payment-chips class).
"""

import pytest
from rest_framework.test import APIClient

from apps.content.baseline import EDITORIAL_BASELINE
from apps.content.schemas import validate_document
from apps.users.models import Role

from .test_phase_rest import _client_for


def test_editorial_baseline_satisfies_the_contract():
    for key, payload in EDITORIAL_BASELINE.items():
        assert validate_document(key, payload) == [], key


@pytest.mark.django_db
@pytest.mark.parametrize(
    "key,payload,offending_path",
    [
        (
            "hero_content",
            {"stats": [{"value": "many", "label": {"bn": "x", "en": "X"}}]},
            "hero_content.stats[0].value",
        ),
        (
            "hero_content",
            {"ctas": [{"label": {"bn": "x", "en": "X"}, "href": "https://evil.example"}]},
            "hero_content.ctas[0].href",
        ),
        (
            "hero_content",
            {"routine": {"items": [{"time": "9am", "name": {"bn": "x", "en": "X"}}]}},
            "hero_content.routine.items[0].time",
        ),
        ("hero_content", {"no_such_key": 1}, "hero_content.no_such_key"),
        (
            "donate_section",
            {
                "funds": [
                    {
                        "purpose": "vacation",
                        "fundCode": "x",
                        "name": {"bn": "x", "en": "X"},
                        "desc": {"bn": "x", "en": "X"},
                        "goal": 100,
                        "art": "heart",
                    }
                ]
            },
            "donate_section.funds[0].purpose",
        ),
        (
            "donate_section",
            {"funds": [{"purpose": "orphanage", "goal": "big", "art": "heart"}]},
            "donate_section.funds[0].goal",
        ),
        # `raised` is not storable: fund progress comes from public-totals.
        (
            "donate_section",
            {"funds": [{"purpose": "orphanage", "goal": 1, "art": "heart", "raised": 999}]},
            "donate_section.funds[0].raised",
        ),
        (
            "donate_section",
            {"methods": [{"id": "bKash", "dot": 7, "acct": "1", "label": {"bn": "x", "en": "X"}}]},
            "donate_section.methods[0].dot",
        ),
        (
            "gallery_media",
            {"tracks": [{"title": {"bn": "x", "en": "X"}, "synth": "heavy-metal"}]},
            "gallery_media.tracks[0].synth",
        ),
        (
            "contact_section",
            {"road": ["just a string"]},
            "contact_section.road[0]",
        ),
        (
            "contact_info",
            {"phones": "01700000000"},
            "contact_info.phones",
        ),
        (
            "section_headings",
            {"institutions": {"stripStats": [{"value": 620, "label": {"bn": "x", "en": "X", "fr": "X"}}]}},
            "section_headings.institutions.stripStats[0].label.fr",
        ),
    ],
)
def test_contract_violations_are_rejected_with_paths(key, payload, offending_path):
    errors = validate_document(key, payload)
    assert any(e.startswith(f"{offending_path}:") for e in errors), errors


@pytest.mark.django_db
def test_patch_valid_document_still_saves():
    editor = _client_for("ed-schema@test.local", Role.CONTENT_EDITOR)
    resp = editor.patch(
        "/api/v1/content/hero/",
        {"title": {"bn": "ফান্দাউক", "en": "Fandauk"}},
        format="json",
    )
    assert resp.status_code == 200


@pytest.mark.django_db
def test_patch_contract_error_returns_400_with_details():
    editor = _client_for("ed-schema2@test.local", Role.CONTENT_EDITOR)
    resp = editor.patch(
        "/api/v1/content/hero/",
        {"stats": [{"value": "many", "label": {"bn": "x", "en": "X"}}]},
        format="json",
    )
    assert resp.status_code == 400
    assert any(
        e.startswith("hero_content.stats[0].value:") for e in resp.data["errors"]
    )


@pytest.mark.django_db
def test_patch_unknown_key_is_rejected():
    editor = _client_for("ed-schema3@test.local", Role.CONTENT_EDITOR)
    resp = editor.patch(
        "/api/v1/content/hero/",
        {"title": {"bn": "x", "en": "X"}, "phantomChips": [{"id": "bKash"}]},
        format="json",
    )
    assert resp.status_code == 400
    assert any("phantomChips" in e for e in resp.data["errors"])


@pytest.mark.django_db
def test_history_entries_list_contract():
    good = [
        {
            "id": "history-1",
            "dateLabel": {"bn": "১৮৭৫", "en": "1875"},
            "title": {"bn": "প্রতিষ্ঠা", "en": "Founding"},
            "body": {"bn": "বিবরণ", "en": "Body"},
            "verify": False,
        }
    ]
    assert validate_document("history_entries", good) == []
    bad = [{"id": "history-1", "body": "plain string not a pair"}]
    assert any(e.startswith("history_entries[0].body:") for e in validate_document("history_entries", bad))


@pytest.mark.django_db
def test_size_guards_keep_precedence_over_schema():
    """Oversized/overlong payloads keep their 413/400 guard responses —
    the schema check runs after the bounds check, not before."""
    editor = _client_for("ed-schema4@test.local", Role.CONTENT_EDITOR)
    big = {"blob": ["a" * 45000] * 6}  # > 256 KB, unknown key either way
    assert editor.patch("/api/v1/content/hero/", big, format="json").status_code == 413
    long_text = {"x": "a" * 50001}
    assert editor.patch("/api/v1/content/hero/", long_text, format="json").status_code == 400
    assert APIClient().get("/api/v1/content/hero/").status_code == 200
