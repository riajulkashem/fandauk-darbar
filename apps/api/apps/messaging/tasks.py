"""Campaign dispatch via Celery with a real-provider seam.

Provider selection (settings): if SMS_PROVIDER_URL /
WHATSAPP_PROVIDER_URL is set, deliveries POST JSON to that HTTPS
endpoint ("Authorization: Bearer <key>"); a 2xx marks DELIVERED.
With no provider configured the mock transport marks deliveries SENT
— never DELIVERED — so counts stay honest until keys arrive.
"""

import json
import logging
import urllib.error
import urllib.request

from celery import shared_task
from django.conf import settings
from django.utils import timezone

from .models import Campaign, MessageDelivery

logger = logging.getLogger(__name__)


def _provider_config(channel):
    if channel == Campaign.Channel.SMS:
        return settings.SMS_PROVIDER_URL, settings.SMS_PROVIDER_API_KEY
    return settings.WHATSAPP_PROVIDER_URL, settings.WHATSAPP_PROVIDER_TOKEN


def send_via_provider(campaign, delivery):
    """Return (status, provider_message_id, error)."""
    url, key = _provider_config(campaign.channel)
    contact = delivery.contact
    person = contact.person
    mobile = getattr(person, "mobile", "") if person else ""
    if not url:
        if getattr(settings, "MESSAGING_REQUIRE_PROVIDER", False):
            return (
                MessageDelivery.Status.FAILED,
                "",
                "Messaging provider is not configured.",
            )
        # Mock transport (local/test only): accepted locally, not provider-confirmed.
        return MessageDelivery.Status.SENT, "", ""
    payload = {
        "to": mobile,
        "body": campaign.body,
        "channel": campaign.channel,
        "campaign": campaign.title_en or str(campaign.pk),
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode(),
        headers={
            "Content-Type": "application/json",
            **({"Authorization": f"Bearer {key}"} if key else {}),
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            body = resp.read().decode("utf-8", "replace")
        provider_id = ""
        try:
            provider_id = str(json.loads(body).get("id", ""))
        except (ValueError, AttributeError):
            pass
        return MessageDelivery.Status.DELIVERED, provider_id, ""
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        logger.exception("Provider send failed for delivery %s", delivery.id)
        return MessageDelivery.Status.FAILED, "", str(exc)[:1000]


def dispatch_campaign(campaign_id: int) -> Campaign:
    campaign = Campaign.objects.get(id=campaign_id)
    if campaign.status == Campaign.Status.SENT:
        return campaign
    if campaign.scheduled_at and campaign.scheduled_at > timezone.now():
        return campaign
    campaign.status = Campaign.Status.SENDING
    campaign.save(update_fields=["status"])
    deliveries = MessageDelivery.objects.filter(
        campaign=campaign, status=MessageDelivery.Status.QUEUED
    ).select_related("contact__person")
    delivered = 0
    for delivery in deliveries.iterator():
        status_value, provider_id, error = send_via_provider(campaign, delivery)
        delivery.status = status_value
        delivery.provider_message_id = provider_id
        delivery.error = error
        delivery.sent_at = timezone.now()
        delivery.save(update_fields=["status", "provider_message_id", "error", "sent_at"])
        if status_value == MessageDelivery.Status.DELIVERED:
            delivered += 1
    campaign.status = Campaign.Status.SENT
    campaign.sent_at = timezone.now()
    campaign.delivered = delivered
    campaign.save(update_fields=["status", "sent_at", "delivered"])
    return campaign


@shared_task(
    name="messaging.dispatch_campaign",
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_kwargs={"max_retries": 3},
)
def dispatch_campaign_task(campaign_id: int):
    return dispatch_campaign(campaign_id).id


@shared_task(name="messaging.dispatch_due_campaigns")
def dispatch_due_campaigns_task():
    """Beat entry: dispatch every campaign whose schedule time arrived."""
    due = Campaign.objects.filter(
        status=Campaign.Status.DRAFT,
        scheduled_at__isnull=False,
        scheduled_at__lte=timezone.now(),
    )
    ids = list(due.values_list("id", flat=True))
    for campaign_id in ids:
        dispatch_campaign(campaign_id)
    return len(ids)

