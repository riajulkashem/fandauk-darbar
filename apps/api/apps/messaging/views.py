"""Messaging API: editor+super only. Sends enqueue Celery dispatch."""

from celery import current_app
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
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

    def _audience_contacts(self, campaign):
        qs = Contact.objects.filter(opted_in=True).select_related("person")
        if campaign.audience_kind == "members":
            qs = qs.filter(person__memberships__isnull=False).distinct()
        elif campaign.audience_kind == "donors":
            qs = qs.filter(
                person__donations__status="verified"
            ).distinct()
        elif campaign.audience_kind == "village" and campaign.audience_value:
            qs = qs.filter(
                Q(person__village_bn__icontains=campaign.audience_value)
                | Q(person__village_en__icontains=campaign.audience_value)
            )
        return [c for c in qs if campaign.channel in (c.channels or [])]

    @action(detail=True, methods=["post"])
    def send(self, request, pk=None):
        from django.conf import settings

        campaign = self.get_object()
        # Production honesty guard: refuse immediate sends when the
        # channel provider is unconfigured (scheduled sends are checked
        # again at dispatch time and fail deliveries visibly).
        if getattr(settings, "MESSAGING_REQUIRE_PROVIDER", False):
            url = (
                settings.SMS_PROVIDER_URL
                if campaign.channel == Campaign.Channel.SMS
                else settings.WHATSAPP_PROVIDER_URL
            )
            scheduled = request.data.get("scheduled_at") or campaign.scheduled_at
            if not url and not scheduled and not request.data.get("force"):
                return Response(
                    {"detail": "Messaging provider is not configured for this channel."},
                    status=409,
                )
        contacts = self._audience_contacts(campaign)
        with transaction.atomic():
            campaign.recipients = len(contacts)
            campaign.save(update_fields=["recipients"])
            # Queue one delivery row per consented, in-audience contact.
            MessageDelivery.objects.filter(campaign=campaign).delete()
            MessageDelivery.objects.bulk_create(
                [MessageDelivery(campaign=campaign, contact=c) for c in contacts]
            )
        # Scheduling: deliveries stay QUEUED until the beat task fires
        # at scheduled_at (`force=true` sends immediately).
        scheduled_for = request.data.get("scheduled_at") or campaign.scheduled_at
        if scheduled_for and not request.data.get("force"):
            from django.utils.dateparse import parse_datetime

            when = (
                scheduled_for
                if hasattr(scheduled_for, "tzinfo")
                else parse_datetime(str(scheduled_for))
            )
            if when is not None and when > timezone.now():
                campaign.scheduled_at = when
                campaign.status = Campaign.Status.DRAFT
                campaign.save(update_fields=["scheduled_at", "status"])
                return Response(CampaignSerializer(campaign).data)
        if campaign.scheduled_at is not None:
            campaign.scheduled_at = None
            campaign.save(update_fields=["scheduled_at"])
        if current_app.conf.task_always_eager:
            dispatch_campaign(campaign.id)
        else:
            try:
                dispatch_campaign_task.delay(campaign.id)
            except Exception:  # noqa: BLE001 — broker unavailable in local dev; run inline
                dispatch_campaign(campaign.id)
        campaign.refresh_from_db()
        return Response(CampaignSerializer(campaign).data)
