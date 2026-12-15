"""Mahfil API: public schedule read + booking create; editor/admin review."""

import secrets

from django.db import transaction
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.users.permissions import ReadOnlyOrEditor

from .models import BookingRequest, Mahfil, MahfilSlot
from .serializers import BookingRequestSerializer, MahfilSerializer, MahfilSlotSerializer


class MahfilViewSet(viewsets.ModelViewSet):
    queryset = Mahfil.objects.select_related("slot").all()
    serializer_class = MahfilSerializer
    permission_classes = [ReadOnlyOrEditor]
    lookup_field = "code"
    filterset_fields = ["type", "status", "district_code"]


class MahfilSlotViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = MahfilSlot.objects.select_related("mahfil").all()
    serializer_class = MahfilSlotSerializer
    permission_classes = [ReadOnlyOrEditor]


class BookingRequestViewSet(viewsets.ModelViewSet):
    """Public create; list/update and confirm/reject need editor or super."""

    queryset = BookingRequest.objects.select_related("mahfil", "slot").all()
    serializer_class = BookingRequestSerializer
    filterset_fields = ["status", "mahfil__code"]
    http_method_names = ["get", "post", "patch", "head", "options"]

    def get_permissions(self):
        if self.action == "create":
            return [AllowAny()]
        return [ReadOnlyOrEditor()]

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
    def _set_status(self, booking, new_status):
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
        booking = self.get_object()
        self._set_status(booking, BookingRequest.Status.CONFIRMED)
        return Response(BookingRequestSerializer(booking).data)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        booking = self.get_object()
        self._set_status(booking, BookingRequest.Status.REJECTED)
        return Response(BookingRequestSerializer(booking).data)
