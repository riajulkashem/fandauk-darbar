"""Editorial baseline seeding (deploy step): idempotent, non-clobbering,
honest about what it refuses to seed."""

import pytest
from django.core.management import call_command

from apps.content.baseline import EDITORIAL_BASELINE
from apps.core.models import SiteSetting

EXPECTED_KEYS = {
    "hero_content",
    "home_intro",
    "section_headings",
    "donate_section",
    "membership_section",
    "contact_section",
    "contact_info",
    "gallery_media",
    "lineage_content",
    "mahfil_section",
    "history_section",
}


@pytest.mark.django_db
def test_seed_editorial_creates_all_baseline_docs():
    call_command("seed_editorial", verbosity=0)
    keys = set(SiteSetting.objects.values_list("key", flat=True))
    assert EXPECTED_KEYS <= keys
    hero = SiteSetting.objects.get(key="hero_content").value
    assert hero["title"]["bn"] == "ফান্দাউক"
    assert len(hero["routine"]["items"]) == 5
    assert len(hero["quotes"]) == 5
    donate = SiteSetting.objects.get(key="donate_section").value
    assert len(donate["funds"]) == 4
    # Fund docs never carry `raised` — progress comes from public-totals.
    assert all("raised" not in f for f in donate["funds"])
    # Single gateway only — the old bKash/Nagad chip class can't return.
    assert [m["id"] for m in donate["methods"]] == ["shurjoPay"]
    headings = SiteSetting.objects.get(key="section_headings").value
    assert len(headings["institutions"]["stripStats"]) == 4


@pytest.mark.django_db
def test_seed_editorial_is_idempotent():
    call_command("seed_editorial", verbosity=0)
    before = {
        r.key: r.value for r in SiteSetting.objects.filter(key__in=EXPECTED_KEYS)
    }
    call_command("seed_editorial", verbosity=0)
    after = {
        r.key: r.value for r in SiteSetting.objects.filter(key__in=EXPECTED_KEYS)
    }
    assert before == after
    assert SiteSetting.objects.filter(key__in=EXPECTED_KEYS).count() == len(EXPECTED_KEYS)


@pytest.mark.django_db
def test_seed_editorial_never_clobbers_admin_edits():
    call_command("seed_editorial", verbosity=0)
    row = SiteSetting.objects.get(key="hero_content")
    edited = dict(row.value)
    edited["title"] = {"bn": "সম্পাদিত", "en": "Edited"}
    row.value = edited
    row.save(update_fields=["value"])

    call_command("seed_editorial", verbosity=0)
    row.refresh_from_db()
    assert row.value["title"]["bn"] == "সম্পাদিত"


@pytest.mark.django_db
def test_baseline_deliberately_excludes_unverified_data():
    """Bank details stay unconfigured; totals stay private — the baseline
    ships approved copy only, never placeholder/unconfirmed values."""
    call_command("seed_editorial", verbosity=0)
    assert "bank_details" not in EDITORIAL_BASELINE
    assert not SiteSetting.objects.filter(key="bank_details").exists()
    assert "publish_totals" not in EDITORIAL_BASELINE
    contact = SiteSetting.objects.get(key="contact_info").value
    assert contact["phones"] == []
    assert contact["email"] == {"bn": "", "en": ""}
    assert contact["officeHoursNeedVerification"] is True
