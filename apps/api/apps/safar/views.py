"""Safar API: public trip reads; payments visible to finance roles only."""

from decimal import Decimal, InvalidOperation

from django.utils import timezone
from rest_framework import status as drf_status
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from apps.core.notifications import send_notification
from apps.core.viewsets import ActionPermissionMixin, StatusActionMixin
from apps.users.models import Person
from apps.users.permissions import (
    IsEditorOrSuper,
    IsFinanceReader,
    ReadOnlyOrEditor,
    get_person,
    get_role,
)

from .models import SafarParticipant, SafarRegistration, SafarTrip
from .serializers import (
    SafarParticipantSerializer,
    SafarRegistrationSerializer,
    SafarTripSerializer,
)


class SafarTripViewSet(ActionPermissionMixin, viewsets.ModelViewSet):
    queryset = SafarTrip.objects.prefetch_related("participants__person", "expenses").all()
    serializer_class = SafarTripSerializer
    lookup_field = "slug"
    filterset_fields = ["status"]
    permission_classes_by_action = {
        "add_participant": [IsFinanceReader],
        "pay_participant": [IsAuthenticated],
        "default": [ReadOnlyOrEditor],
    }

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["role"] = get_role(self.request.user) if self.request else None
        ctx["person"] = get_person(self.request.user) if self.request else None
        return ctx

    @action(detail=True, methods=["post"], url_path="participants")
    def add_participant(self, request, slug=None):
        """Record/update a participant payment (finance roles only)."""
        if get_role(request.user) not in ("super_admin", "accountant"):
            return Response({"detail": "Forbidden."}, status=403)
        trip = self.get_object()
        person_id = request.data.get("person")
        person_code = request.data.get("person_code")
        person = None
        if person_id:
            person = Person.objects.filter(pk=person_id).first()
        elif person_code:
            person = Person.objects.filter(code=person_code).first()
        if person is None:
            return Response({"detail": "Unknown person."}, status=400)
        try:
            due = Decimal(str(request.data.get("due", "0")))
            paid = Decimal(str(request.data.get("paid", "0")))
        except InvalidOperation:
            return Response({"detail": "due/paid must be numbers."}, status=400)
        participant, _created = SafarParticipant.objects.update_or_create(
            trip=trip, person=person, defaults={"due": due, "paid": paid}
        )
        return Response(
            SafarParticipantSerializer(participant, context={"role": "accountant"}).data,
            status=201,
        )


    @action(detail=True, methods=["post"], url_path=r"participants/(?P<participant_id>[0-9]+)/pay")
    def pay_participant(self, request, slug=None, participant_id=None):
        """Create a pending safar donation for a participant's balance.

        The donor (own participant row) or finance may start payment;
        the returned donation then flows through the normal shurjoPay
        initiate -> verify path, and verification credits the
        participant (see donations.services.verify_donation).
        """
        from apps.donations.models import Donation, PaymentTransaction
        from apps.donations.services import mock_provider_enabled, new_transaction_ref

        trip = self.get_object()
        participant = trip.participants.filter(pk=participant_id).first()
        if participant is None:
            _raise_404()
        role = get_role(request.user)
        person = get_person(request.user)
        is_own = person is not None and participant.person_id == person.pk
        if not is_own and role not in ("super_admin", "accountant"):
            return Response({"detail": "Forbidden."}, status=drf_status.HTTP_403_FORBIDDEN)
        balance = participant.due - participant.paid
        if balance <= 0:
            return Response({"detail": "Nothing due for this participant."}, status=drf_status.HTTP_400_BAD_REQUEST)
        donation = Donation.objects.create(
            person=participant.person,
            donor_name_bn=participant.person.name_bn,
            donor_name_en=participant.person.name_en,
            anonymous=False,
            mobile=participant.person.mobile,
            purpose=Donation.Purpose.SAFAR,
            safar_trip=trip,
            amount=balance,
            transaction_ref=new_transaction_ref(),
            date=timezone.localdate(),
        )
        PaymentTransaction.objects.create(
            donation=donation,
            provider=(
                PaymentTransaction.Provider.MOCK
                if mock_provider_enabled()
                else PaymentTransaction.Provider.SHURJOPAY
            ),
            provider_txn_id=donation.transaction_ref,
            payload={"source": "safar-participant-pay"},
        )
        return Response(
            {"donation_id": donation.pk, "transaction_ref": donation.transaction_ref},
            status=drf_status.HTTP_201_CREATED,
        )


def _raise_404():
    from django.http import Http404

    raise Http404


class SafarRegistrationViewSet(
    ActionPermissionMixin, StatusActionMixin, viewsets.ModelViewSet
):
    """Public registration request; editor/super review."""

    queryset = SafarRegistration.objects.select_related("trip").all()
    serializer_class = SafarRegistrationSerializer
    filterset_fields = ["status", "trip__slug"]
    http_method_names = ["get", "post", "patch", "head", "options"]
    permission_classes_by_action = {
        "create": [AllowAny],
        "default": [IsEditorOrSuper],
    }

    def get_throttles(self):
        if getattr(self, "action", None) == "create":
            self.throttle_scope = "public_form"
            return [ScopedRateThrottle()]
        return super().get_throttles()

    def create(self, request, *args, **kwargs):
        """Accept trip_slug (public forms use slugs) as well as trip id."""
        from rest_framework import status
        from rest_framework.response import Response as DRFResponse

        data = dict(request.data) if hasattr(request.data, "keys") else {}
        slug = data.pop("trip_slug", None)
        if slug and not data.get("trip"):
            trip = SafarTrip.objects.filter(slug=slug).first()
            if trip is None:
                return DRFResponse(
                    {"detail": "Unknown trip."}, status=status.HTTP_400_BAD_REQUEST
                )
            data["trip"] = trip.id
        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return DRFResponse(serializer.data, status=status.HTTP_201_CREATED)

    def perform_status_change(self, reg, new_status):
        super().perform_status_change(reg, new_status)
        if new_status == SafarRegistration.Status.APPROVED:
            import re
            import secrets

            code = re.sub(r"[^a-z0-9]+", "-", reg.name.lower()).strip("-")[:40] or "safar-member"
            person, _ = Person.objects.get_or_create(
                mobile=reg.mobile,
                defaults={
                    "code": f"{code}-{secrets.token_hex(2)}",
                    "name_bn": reg.name,
                    "name_en": reg.name,
                    "email": reg.email,
                },
            )
            participant, _created = SafarParticipant.objects.get_or_create(
                trip=reg.trip,
                person=person,
                defaults={"due": reg.trip.cost_amount or 0, "paid": 0},
            )
            _ = participant
        if reg.email:
            verdict = (
                "approved / অনুমোদিত"
                if new_status == SafarRegistration.Status.APPROVED
                else "received / গৃহীত"
            )
            send_notification(
                recipient=reg.email,
                subject=f"Fandauk Darbar Sharif — safar registration {verdict}",
                body=(
                    f"Your safar registration for {reg.trip.destination_en} was {verdict}.\n"
                    "আপনার সফর নিবন্ধনের অবস্থা আপডেট হয়েছে।"
                ),
                kind="safar_registration",
                ref=str(reg.pk),
            )

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        return self.status_action(SafarRegistration.Status.APPROVED)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        return self.status_action(SafarRegistration.Status.REJECTED)
