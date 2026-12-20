"""Safar API: public trip reads; payments visible to finance roles only."""

from decimal import Decimal, InvalidOperation

from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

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
        "default": [ReadOnlyOrEditor],
    }

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["role"] = get_role(self.request.user) if self.request else None
        ctx["person"] = get_person(self.request.user) if self.request else None
        return ctx

    def list(self, request, *args, **kwargs):
        if not request.user.is_authenticated:
            # Strip participant/expenses payloads for anonymous/public reads
            # by removing prefetched relations from serializer output.
            response = super().list(request, *args, **kwargs)
            data = response.data.get("results", response.data)
            for row in data:
                row["participants"] = []
                row["expenses"] = []
            return response
        return super().list(request, *args, **kwargs)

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

    def retrieve(self, request, *args, **kwargs):
        if not request.user.is_authenticated:
            instance = self.get_object()
            data = SafarTripSerializer(instance, context={"role": None}).data
            data["participants"] = []
            data["expenses"] = []
            return Response(data)
        return super().retrieve(request, *args, **kwargs)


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

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        return self.status_action(SafarRegistration.Status.APPROVED)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        reg = self.get_object()
        reg.status = SafarRegistration.Status.REJECTED
        reg.save(update_fields=["status"])
        return Response(SafarRegistrationSerializer(reg).data)
