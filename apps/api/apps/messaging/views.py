"""Messaging API: editor+super only. Sends enqueue Celery dispatch."""

from celery import current_app
from django.db import transaction
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.users.permissions import IsEditorOrSuper

from .models import Campaign, Contact, MessageDelivery
from .serializers import CampaignSerializer, ContactSerializer
from .tasks import dispatch_campaign, dispatch_campaign_task


class ContactViewSet(viewsets.ModelViewSet):
    queryset = Contact.objects.select_related("person").all()
    serializer_class = ContactSerializer
    permission_classes = [IsEditorOrSuper]


class CampaignViewSet(viewsets.ModelViewSet):
    queryset = Campaign.objects.all()
    serializer_class = CampaignSerializer
    permission_classes = [IsEditorOrSuper]
    filterset_fields = ["status", "channel"]

    @action(detail=True, methods=["post"])
    def send(self, request, pk=None):
        campaign = self.get_object()
        contacts = list(Contact.objects.filter(opted_in=True))
        with transaction.atomic():
            campaign.recipients = len(contacts)
            campaign.save(update_fields=["recipients"])
            # Queue one delivery row per consented contact on the channel.
            MessageDelivery.objects.filter(campaign=campaign).delete()
            MessageDelivery.objects.bulk_create(
                [
                    MessageDelivery(campaign=campaign, contact=c)
                    for c in contacts
                    if campaign.channel in (c.channels or [])
                ]
            )
        if current_app.conf.task_always_eager:
            dispatch_campaign(campaign.id)
        else:
            try:
                dispatch_campaign_task.delay(campaign.id)
            except Exception:  # noqa: BLE001 — broker unavailable in local dev; run inline
                dispatch_campaign(campaign.id)
        campaign.refresh_from_db()
        return Response(CampaignSerializer(campaign).data)
