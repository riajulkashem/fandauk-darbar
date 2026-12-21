
from apps.core.serializers import AuditedModelSerializer, related_slug

from .models import BookingRequest, Mahfil, MahfilSlot


class MahfilSlotSerializer(AuditedModelSerializer):
    class Meta:
        model = MahfilSlot
        fields = ["id", "code", "mahfil"]


class MahfilSerializer(AuditedModelSerializer):
    slot_code = related_slug("slot.code")

    class Meta:
        model = Mahfil
        fields = "__all__"


class BookingRequestSerializer(AuditedModelSerializer):
    mahfil_code = related_slug("mahfil.code")
    slot_code = related_slug("slot.code")

    class Meta:
        model = BookingRequest
        fields = "__all__"
        read_only_fields = ["status", "created_at"]
