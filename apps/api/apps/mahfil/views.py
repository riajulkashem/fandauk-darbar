"""Mahfil API: public schedule read + booking create; editor/admin review."""

import secrets

from django.db import transaction
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.throttling import ScopedRateThrottle

from apps.core.viewsets import ActionPermissionMixin, StatusActionMixin
from apps.users.permissions import IsEditorOrSuper, ReadOnlyOrEditor

from .models import BookingRequest, Mahfil, MahfilSlot
from .serializers import BookingRequestSerializer, MahfilSerializer, MahfilSlotSerializer


class MahfilViewSet(viewsets.ModelViewSet):
    queryset = Mahfil.objects.select_related("slot").all()
    serializer_class = MahfilSerializer
    permission_classes = [ReadOnlyOrEditor]
    lookup_field = "code"
    filterset_fields = ["type", "status", "district_code"]


class MahfilSlotViewSet(viewsets.ModelViewSet):
    queryset = MahfilSlot.objects.select_related("mahfil").all()
    serializer_class = MahfilSlotSerializer
    permission_classes = [ReadOnlyOrEditor]


class BookingRequestViewSet(
    ActionPermissionMixin, StatusActionMixin, viewsets.ModelViewSet
):
    """Public create; list/update and confirm/reject need editor or super."""

    queryset = BookingRequest.objects.select_related("mahfil", "slot").all()
    serializer_class = BookingRequestSerializer
    filterset_fields = ["status", "mahfil__code"]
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

    def perform_create(self, serializer):
        slot_code = self.request.data.get("slot_code") or self.request.data.get("slot")
        slot = MahfilSlot.objects.filter(code=slot_code).first() if slot_code else None
        mahfil = slot.mahfil if slot else None
        if mahfil is None and slot_code:
            mahfil = Mahfil.objects.filter(code=slot_code).first()
        booking = serializer.save(
            slot=slot,
            mahfil=mahfil,
            code=f"FDS-BK-{secrets.token_hex(3).upper()}",
        )
        if mahfil and mahfil.status == Mahfil.Status.OPEN:
            mahfil.status = Mahfil.Status.REQUESTED
            mahfil.save(update_fields=["status"])
        return booking

    @transaction.atomic
    def perform_status_change(self, booking, new_status):
        booking.status = new_status
        booking.save(update_fields=["status"])
        if booking.mahfil:
            if new_status == BookingRequest.Status.CONFIRMED:
                booking.mahfil.status = Mahfil.Status.BOOKED
            elif new_status == BookingRequest.Status.REJECTED and (
                booking.mahfil.status == Mahfil.Status.REQUESTED
            ):
                booking.mahfil.status = Mahfil.Status.OPEN
            booking.mahfil.save(update_fields=["status"])

    @action(detail=True, methods=["post"])
    def confirm(self, request, pk=None):
        return self.status_action(BookingRequest.Status.CONFIRMED)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        return self.status_action(BookingRequest.Status.REJECTED)
