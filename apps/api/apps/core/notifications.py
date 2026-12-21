"""Transactional email notifications with an audit log row per attempt.

Status-change emails (donation receipt, booking/membership/safar
reviews, contact replies, OTP codes) go through here so every attempt
is recorded in EmailNotification and failures never break the caller.
SMS/WhatsApp notifications deliberately do not live here — campaigns
in apps.messaging own those channels.
"""

import logging

from django.conf import settings
from django.core.mail import EmailMessage

from .models import EmailNotification

logger = logging.getLogger(__name__)


def send_notification(*, recipient, subject, body, kind, ref="", attachments=None):
    """Send one email and log it. Returns the EmailNotification or None.

    attachments: optional list of (filename, bytes, mimetype) tuples.
    Never raises — a failed email is logged with status=failed.
    """
    recipient = (recipient or "").strip()
    if not recipient:
        return None
    try:
        message = EmailMessage(
            subject=subject,
            body=body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[recipient],
        )
        for filename, content, mimetype in attachments or []:
            message.attach(filename, content, mimetype)
        message.send(fail_silently=False)
        return EmailNotification.objects.create(
            recipient=recipient, subject=subject, kind=kind, ref=ref, status="sent"
        )
    except Exception as exc:
        logger.exception("Email notification failed (%s -> %s)", kind, recipient)
        return EmailNotification.objects.create(
            recipient=recipient,
            subject=subject,
            kind=kind,
            ref=ref,
            status="failed",
            error=str(exc)[:1000],
        )
