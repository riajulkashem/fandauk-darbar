"""Safar API: public trip reads; payments visible to finance roles only."""

from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.users.permissions import ReadOnlyOrEditor, get_role

from .models import SafarRegistration, SafarTrip
from .serializers import SafarRegistrationSerializer, SafarTripSerializer


class SafarTripViewSet(viewsets.ModelViewSet):
    queryset = SafarTrip.objects.prefetch_related("participants__person", "expenses").all()
    serializer_class = SafarTripSerializer
    permission_classes = [ReadOnlyOrEditor]
    lookup_field = "slug"
    filterset_fields = ["status"]

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["role"] = get_role(self.request.user) if self.request else None
        ctx["profile"] = getattr(self.request.user, "profile", None) if self.request else None
        return ctx

    def get_queryset(self):
        qs = super().get_queryset()
        # Public (anonymous) reads: trip info only, no participants.
        if not self.request or not self.request.user.is_authenticated:
            return qs
        return qs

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

    def retrieve(self, request, *args, **kwargs):
        if not request.user.is_authenticated:
            instance = self.get_object()
            data = SafarTripSerializer(instance, context={"role": None}).data
            data["participants"] = []
            data["expenses"] = []
            return Response(data)
        return super().retrieve(request, *args, **kwargs)


class SafarRegistrationViewSet(viewsets.ModelViewSet):
    """Public registration request; editor/super review."""

    queryset = SafarRegistration.objects.select_related("trip").all()
    serializer_class = SafarRegistrationSerializer
    filterset_fields = ["status", "trip__slug"]
    http_method_names = ["get", "post", "patch", "head", "options"]

    def get_permissions(self):
        if self.action == "create":
            return [AllowAny()]
        return [ReadOnlyOrEditor()]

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
        reg = self.get_object()
        reg.status = SafarRegistration.Status.APPROVED
        reg.save(update_fields=["status"])
        return Response(SafarRegistrationSerializer(reg).data)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        reg = self.get_object()
        reg.status = SafarRegistration.Status.REJECTED
        reg.save(update_fields=["status"])
        return Response(SafarRegistrationSerializer(reg).data)
