"""Messaging Phase 3: audience segments, scheduling, honest mock status."""

from datetime import timedelta

import pytest
from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.members.models import Membership
from apps.messaging.models import Campaign, Contact, MessageDelivery
from apps.messaging.tasks import dispatch_campaign, dispatch_due_campaigns_task
from apps.users.models import Person, Profile, Role


def _client_for(email, role):
    user = User.objects.create_user(username=email, email=email, password="pw-123456")
    Profile.objects.create(user=user, role=role)
    client = APIClient()
    token, _ = Token.objects.get_or_create(user=user)
    client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return client


def _person(code, village="Fandauk"):
    return Person.objects.create(
        code=code, name_bn=code, name_en=code, mobile="01700000000",
        village_bn=village, village_en=village,
    )


@pytest.mark.django_db
def test_audience_village_and_members_filter():
    p_member = _person("aud-member")
    Membership.objects.create(person=p_member, kind="donor")
    Contact.objects.create(person=p_member, channels=["sms"], opted_in=True)
    p_plain = _person("aud-plain", village="Otherpara")
    Contact.objects.create(person=p_plain, channels=["sms"], opted_in=True)

    editor = _client_for("ed-aud@test.local", Role.CONTENT_EDITOR)
    camp = Campaign.objects.create(
        title_bn="t", title_en="t", channel="sms", body="hi",
        audience_kind="members",
    )
    resp = editor.post(f"/api/v1/messaging/campaigns/{camp.id}/send/", {}, format="json")
    assert resp.status_code == 200
    assert resp.data["recipients"] == 1

    camp2 = Campaign.objects.create(
        title_bn="t", title_en="t", channel="sms", body="hi",
        audience_kind="village", audience_value="Otherpara",
    )
    resp = editor.post(f"/api/v1/messaging/campaigns/{camp2.id}/send/", {}, format="json")
    assert resp.data["recipients"] == 1
    assert MessageDelivery.objects.get(campaign=camp2).contact.person.code == "aud-plain"


@pytest.mark.django_db
def test_future_schedule_defers_until_due():
    p = _person("aud-sched")
    Contact.objects.create(person=p, channels=["sms"], opted_in=True)
    camp = Campaign.objects.create(
        title_bn="t", title_en="t", channel="sms", body="hi",
        scheduled_at=timezone.now() + timedelta(hours=1),
    )
    # Direct dispatch respects the schedule: nothing sends early.
    result = dispatch_campaign(camp.pk)
    assert result.status == Campaign.Status.DRAFT
    # Queue via send (scheduled): deliveries exist but stay QUEUED.
    editor = _client_for("ed-beat@test.local", Role.CONTENT_EDITOR)
    resp = editor.post(f"/api/v1/messaging/campaigns/{camp.id}/send/", {}, format="json")
    assert resp.status_code == 200
    assert MessageDelivery.objects.filter(campaign=camp, status="queued").count() == 1
    camp.refresh_from_db()
    assert camp.status == Campaign.Status.DRAFT
    # Once due, the beat entry dispatches it.
    camp.scheduled_at = timezone.now() - timedelta(minutes=1)
    camp.save(update_fields=["scheduled_at"])
    assert dispatch_due_campaigns_task() == 1
    camp.refresh_from_db()
    assert camp.status == Campaign.Status.SENT
    delivery = MessageDelivery.objects.get(campaign=camp)
    assert delivery.status == "sent"  # honest mock: not DELIVERED
    assert delivery.sent_at is not None


@pytest.mark.django_db
def test_send_with_future_scheduled_at_keeps_draft():
    editor = _client_for("ed-sched@test.local", Role.CONTENT_EDITOR)
    camp = Campaign.objects.create(title_bn="t", title_en="t", channel="sms", body="hi")
    future = (timezone.now() + timedelta(days=1)).isoformat()
    resp = editor.post(
        f"/api/v1/messaging/campaigns/{camp.id}/send/",
        {"scheduled_at": future},
        format="json",
    )
    assert resp.status_code == 200
    camp.refresh_from_db()
    assert camp.status == Campaign.Status.DRAFT
    assert camp.scheduled_at is not None
    # Deliveries are queued for the beat task, none sent yet.
    assert MessageDelivery.objects.filter(campaign=camp, status="queued").count() == MessageDelivery.objects.filter(campaign=camp).count()
