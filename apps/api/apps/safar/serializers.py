from django.db.models import Sum
from rest_framework import serializers

from apps.content.serializers import media_file_url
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
    expenses = serializers.SerializerMethodField()
    # Derived counts (PRD: headcount derives from participants). The
    # stored registered_count/collected columns remain for backward
    # compatibility but the API always serves the computed values.
    registered_count = serializers.SerializerMethodField()
    collected = serializers.SerializerMethodField()
    cover_url = serializers.SerializerMethodField()

    class Meta:
        model = SafarTrip
        fields = "__all__"

    def get_registered_count(self, obj):
        return obj.participants.count()

    def get_collected(self, obj):
        total = obj.participants.aggregate(s=Sum("paid"))["s"] or 0
        return f"{total:.2f}"

    def get_cover_url(self, obj):
        return media_file_url(obj.cover_image, self, "media-asset-file")

    def get_participants(self, obj):
        role = self.context.get("role")
        if role in ("super_admin", "accountant"):
            qs = obj.participants.select_related("person").all()
            return SafarParticipantSerializer(qs, many=True, context=self.context).data
        if role == "donor_member":
            person = self.context.get("person")
            qs = obj.participants.select_related("person").filter(person=person) if person else obj.participants.none()
            return SafarParticipantSerializer(qs, many=True, context=self.context).data
        return []

    def get_expenses(self, obj):
        if self.context.get("role") in ("super_admin", "accountant"):
            return SafarExpenseSerializer(obj.expenses.all(), many=True).data
        return []


class SafarRegistrationSerializer(AuditedModelSerializer):
    trip_slug = related_slug("trip.slug")

    class Meta:
        model = SafarRegistration
        fields = "__all__"
        read_only_fields = ["status", "created_at"]
