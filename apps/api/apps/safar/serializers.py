from rest_framework import serializers

from .models import SafarExpense, SafarParticipant, SafarRegistration, SafarTrip


class SafarParticipantSerializer(serializers.ModelSerializer):
    person_code = serializers.SlugField(source="person.code", read_only=True, default=None)
    payment_status = serializers.SerializerMethodField()

    class Meta:
        model = SafarParticipant
        fields = ["id", "person", "person_code", "due", "paid", "payment_status"]

    def get_payment_status(self, obj):
        if self.context.get("role") == "content_editor":
            return None
        return obj.payment_status

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if self.context.get("role") == "content_editor":
            # Editors see trips, never participant payment amounts.
            data.pop("due", None)
            data.pop("paid", None)
        return data


class SafarExpenseSerializer(serializers.ModelSerializer):
    class Meta:
        model = SafarExpense
        fields = "__all__"


class SafarTripSerializer(serializers.ModelSerializer):
    participants = serializers.SerializerMethodField()
    expenses = SafarExpenseSerializer(many=True, read_only=True)

    class Meta:
        model = SafarTrip
        fields = "__all__"

    def get_participants(self, obj):
        role = self.context.get("role")
        qs = obj.participants.select_related("person").all()
        if role == "donor_member":
            profile = self.context.get("profile")
            person = getattr(profile, "person", None)
            qs = qs.filter(person=person) if person else qs.none()
        return SafarParticipantSerializer(qs, many=True, context=self.context).data


class SafarRegistrationSerializer(serializers.ModelSerializer):
    trip_slug = serializers.SlugField(source="trip.slug", read_only=True, default=None)

    class Meta:
        model = SafarRegistration
        fields = "__all__"
        read_only_fields = ["status", "created_at"]
