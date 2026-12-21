"""Messaging: contact directory (consent-gated) and SMS/WhatsApp campaigns."""

from django.db import models

from apps.core.models import AuditedModel


class Contact(AuditedModel):
    person = models.OneToOneField(
        "users.Person", on_delete=models.CASCADE, related_name="contact"
    )
    # ["sms", "whatsapp"] channel preferences
    channels = models.JSONField(default=list, blank=True)
    opted_in = models.BooleanField(default=False)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return str(self.person)


class Campaign(AuditedModel):
    class Channel(models.TextChoices):
        SMS = "sms", "SMS"
        WHATSAPP = "whatsapp", "WhatsApp"

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        SENDING = "sending", "Sending"
        SENT = "sent", "Sent"

    title_bn = models.CharField(max_length=240)
    title_en = models.CharField(max_length=240)
    channel = models.CharField(max_length=12, choices=Channel.choices, db_index=True)
    status = models.CharField(
        max_length=12, choices=Status.choices, default=Status.DRAFT, db_index=True
    )
    recipients = models.PositiveIntegerField(default=0)
    delivered = models.PositiveIntegerField(null=True, blank=True)
    body = models.TextField(blank=True, default="")
    sent_at = models.DateTimeField(null=True, blank=True)
    scheduled_at = models.DateTimeField(null=True, blank=True, db_index=True)
    audience_kind = models.CharField(
        max_length=16,
        choices=[
            ("all", "All opted-in contacts"),
            ("members", "Members only"),
            ("donors", "Verified donors only"),
            ("village", "By village"),
        ],
        default="all",
    )
    audience_value = models.CharField(max_length=160, blank=True, default="")

    class Meta:
        ordering = ["-created_at", "-id"]


class MessageDelivery(AuditedModel):
    class Status(models.TextChoices):
        QUEUED = "queued", "Queued"
        SENT = "sent", "Sent"
        DELIVERED = "delivered", "Delivered"
        FAILED = "failed", "Failed"

    campaign = models.ForeignKey(
        Campaign, on_delete=models.CASCADE, related_name="deliveries"
    )
    contact = models.ForeignKey(
        Contact, on_delete=models.CASCADE, related_name="deliveries"
    )
    status = models.CharField(
        max_length=12, choices=Status.choices, default=Status.QUEUED, db_index=True
    )
    provider_message_id = models.CharField(max_length=120, blank=True, default="")
    error = models.TextField(blank=True, default="")
    sent_at = models.DateTimeField(null=True, blank=True)
    cost = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
