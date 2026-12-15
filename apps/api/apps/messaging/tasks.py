"""Campaign dispatch via Celery.

Locally there is no SMS/WhatsApp provider configured, so dispatch is a
mock provider: deliveries are marked delivered and logged. Real
providers plug into `dispatch_campaign` without changing callers.
"""

from celery import shared_task
from django.utils import timezone

from .models import Campaign, MessageDelivery


def dispatch_campaign(campaign_id: int) -> Campaign:
    campaign = Campaign.objects.get(id=campaign_id)
    if campaign.status == Campaign.Status.SENT:
        return campaign
    campaign.status = Campaign.Status.SENDING
    campaign.save(update_fields=["status"])
    deliveries = MessageDelivery.objects.filter(
        campaign=campaign, status=MessageDelivery.Status.QUEUED
    )
    delivered = 0
    for delivery in deliveries.iterator():
        # Mock provider: no external send in dev (keys come from env).
        delivery.status = MessageDelivery.Status.DELIVERED
        delivery.save(update_fields=["status"])
        delivered += 1
    campaign.status = Campaign.Status.SENT
    campaign.sent_at = timezone.now()
    campaign.delivered = delivered if deliveries.exists() else campaign.recipients
    campaign.save(update_fields=["status", "sent_at", "delivered"])
    return campaign


@shared_task(name="messaging.dispatch_campaign")
def dispatch_campaign_task(campaign_id: int):
    return dispatch_campaign(campaign_id).id
