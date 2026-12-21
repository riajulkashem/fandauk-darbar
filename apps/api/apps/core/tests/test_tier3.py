"""Tier 3 tests: messaging counts, membership audit actor, pagination, prayer method, 64 districts, total_given."""

from decimal import Decimal

import pytest
from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.core.models import AuditLog
from apps.donations.models import Donation
from apps.islamic_tools.views import DISTRICTS
from apps.members.models import MembershipApplication
from apps.messaging.models import Campaign, Contact, MessageDelivery
from apps.messaging.tasks import dispatch_campaign
from apps.users.models import Person, Profile, Role

PASSWORD = "test-password-123"


@pytest.fixture
def make_user(db):
    def _make(email, role):
        user = User.objects.create_user(username=email, email=email, password=PASSWORD)
        Profile.objects.create(user=user, role=role)
        return user

    return _make


def client_for(user):
    c = APIClient()
    token, _ = Token.objects.get_or_create(user=user)
    c.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return c


@pytest.mark.django_db
def test_messaging_filters_recipients_by_channel_and_mock_never_claims_delivered(make_user):
    p_sms = Person.objects.create(code="m-sms", name_bn="a", name_en="a", mobile="0171")
    p_wa = Person.objects.create(code="m-wa", name_bn="b", name_en="b", mobile="0172")
    p_off = Person.objects.create(code="m-off", name_bn="c", name_en="c", mobile="0173")
    Contact.objects.create(person=p_sms, channels=["sms"], opted_in=True)
    Contact.objects.create(person=p_wa, channels=["whatsapp"], opted_in=True)
    Contact.objects.create(person=p_off, channels=["sms"], opted_in=False)

    campaign = Campaign.objects.create(
        title_bn="SMS", title_en="SMS", channel="sms", body="Test"
    )
    editor = client_for(make_user("ed-msg@t.local", Role.CONTENT_EDITOR))
    resp = editor.post(f"/api/v1/messaging/campaigns/{campaign.id}/send/", {}, format="json")
    assert resp.status_code == 200
    campaign.refresh_from_db()
    assert campaign.recipients == 1
    # Honest mock transport: accepted (SENT) but never provider-confirmed
    # DELIVERED until a real SMS/WhatsApp provider is configured.
    assert campaign.delivered == 0
    assert MessageDelivery.objects.filter(campaign=campaign, status="sent").count() == 1

    # Direct dispatch_campaign on already-sent campaign is idempotent
    dispatch_campaign(campaign.id)
    campaign.refresh_from_db()
    assert campaign.delivered == 0


@pytest.mark.django_db
def test_membership_approve_logs_actor(make_user):
    editor_user = make_user("ed-app@t.local", Role.CONTENT_EDITOR)
    app = MembershipApplication.objects.create(
        type="donor", name="Test Applicant", mobile="01788888888", village="Fandauk"
    )
    resp = client_for(editor_user).post(
        f"/api/v1/members/applications/{app.id}/approve/", {}, format="json"
    )
    assert resp.status_code == 200
    audit = AuditLog.objects.filter(action_en="Membership application approved").first()
    assert audit is not None
    assert audit.actor_id == editor_user.id


@pytest.mark.django_db
def test_admin_inbox_and_users_are_paginated(make_user):
    sup = client_for(make_user("sup-page@t.local", Role.SUPER_ADMIN))
    r_inbox = sup.get("/api/v1/admin/inbox/?page=1&page_size=5")
    assert r_inbox.status_code == 200
    assert set(r_inbox.json()) >= {"count", "next", "previous", "results"}

    r_users = sup.get("/api/v1/admin/users/?page=1&page_size=5")
    assert r_users.status_code == 200
    assert set(r_users.json()) >= {"count", "next", "previous", "results"}


@pytest.mark.django_db
def test_prayer_settings_method_code_and_madhab(make_user):
    sup = client_for(make_user("sup-prayer@t.local", Role.SUPER_ADMIN))
    assert sup.patch(
        "/api/v1/islamic-tools/settings/",
        {"methodCode": "INVALID"},
        format="json",
    ).status_code == 400
    resp = sup.patch(
        "/api/v1/islamic-tools/settings/",
        {"methodCode": "UMM_AL_QURA", "madhab": "SHAFI", "hijriOffsetDays": -1},
        format="json",
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["methodCode"] == "UMM_AL_QURA"
    assert data["madhab"] == "SHAFI"
    assert data["hijriOffsetDays"] == -1


def test_districts_contains_all_64_bangladesh_districts():
    assert len(DISTRICTS) == 64
    assert DISTRICTS[0]["id"] == "brahmanbaria"
    ids = [d["id"] for d in DISTRICTS]
    assert len(set(ids)) == 64


@pytest.mark.django_db
def test_person_total_given_is_fixed_two_decimals(make_user):
    p = Person.objects.create(code="p-dec", name_bn="n", name_en="n", mobile="01766666666")
    Donation.objects.create(
        person=p, purpose="general", amount=Decimal(500), status="verified",
        transaction_ref="TXN-DEC-1", date="2026-12-20",
    )
    acc = client_for(make_user("acc-dec@t.local", Role.ACCOUNTANT))
    row = acc.get("/api/v1/persons/?code=p-dec").json()["results"][0]
    assert row["total_given"] == "500.00"
