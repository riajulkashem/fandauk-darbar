from rest_framework import serializers

from apps.core.serializers import AuditedModelSerializer, related_slug

from .models import SafarExpense, SafarParticipant, SafarRegistration, SafarTrip


class SafarParticipantSerializer(AuditedModelSerializer):
    person_code = related_slug("person.code")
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


class SafarExpenseSerializer(AuditedModelSerializer):
    class Meta:
        model = SafarExpense
        fields = "__all__"


class SafarTripSerializer(AuditedModelSerializer):
    participants = serializers.SerializerMethodField()
    expenses = SafarExpenseSerializer(many=True, read_only=True)

    class Meta:
        model = SafarTrip
        fields = "__all__"

    def get_participants(self, obj):
        role = self.context.get("role")
        qs = obj.participants.select_related("person").all()
        if role == "donor_member":
            person = self.context.get("person")
            qs = qs.filter(person=person) if person else qs.none()
        return SafarParticipantSerializer(qs, many=True, context=self.context).data


class SafarRegistrationSerializer(AuditedModelSerializer):
    trip_slug = related_slug("trip.slug")

    class Meta:
        model = SafarRegistration
        fields = "__all__"
        read_only_fields = ["status", "created_at"]
