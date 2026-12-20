from rest_framework import serializers

from apps.core.serializers import related_slug

from .models import BookingRequest, Mahfil, MahfilSlot


class MahfilSlotSerializer(serializers.ModelSerializer):
    class Meta:
        model = MahfilSlot
        fields = ["id", "code", "mahfil"]


class MahfilSerializer(serializers.ModelSerializer):
    slot_code = related_slug("slot.code")

    class Meta:
        model = Mahfil
        fields = "__all__"


class BookingRequestSerializer(serializers.ModelSerializer):
    mahfil_code = related_slug("mahfil.code")
    slot_code = related_slug("slot.code")

    class Meta:
        model = BookingRequest
        fields = "__all__"
        read_only_fields = ["status", "created_at"]
