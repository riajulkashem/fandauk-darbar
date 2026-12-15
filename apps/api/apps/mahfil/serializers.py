from rest_framework import serializers

from .models import BookingRequest, Mahfil, MahfilSlot


class MahfilSlotSerializer(serializers.ModelSerializer):
    class Meta:
        model = MahfilSlot
        fields = ["id", "code", "mahfil"]


class MahfilSerializer(serializers.ModelSerializer):
    slot_code = serializers.SlugField(source="slot.code", read_only=True, default=None)

    class Meta:
        model = Mahfil
        fields = "__all__"


class BookingRequestSerializer(serializers.ModelSerializer):
    mahfil_code = serializers.SlugField(source="mahfil.code", read_only=True, default=None)
    slot_code = serializers.SlugField(source="slot.code", read_only=True, default=None)

    class Meta:
        model = BookingRequest
        fields = "__all__"
        read_only_fields = ["status", "created_at"]
