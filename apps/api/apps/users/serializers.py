from decimal import Decimal

from django.db.models import Sum
from rest_framework import serializers

from apps.core.serializers import AuditedModelSerializer

from .models import Person, Profile


class PersonSerializer(AuditedModelSerializer):
    memberships = serializers.SerializerMethodField()
    total_given = serializers.SerializerMethodField()

    class Meta:
        model = Person
        fields = [
            "id",
            "code",
            "name_bn",
            "name_en",
            "mobile",
            "village_bn",
            "village_en",
            "memberships",
            "total_given",
        ]

    def get_memberships(self, obj):
        return [
            {
                "kind": m.kind,
                "project_code": m.project.code if m.project else None,
                "since_bn": m.since_bn,
                "since_en": m.since_en,
            }
            for m in obj.memberships.all()
        ]

    def get_total_given(self, obj):
        # Viewset annotates total_given; fall back to aggregate for
        # standalone serializer use (single-object contexts).
        if hasattr(obj, "total_given"):
            val = obj.total_given or 0
        else:
            val = obj.donations.filter(status="verified").aggregate(s=Sum("amount"))["s"] or 0
        return f"{Decimal(str(val)):.2f}"


class ProfileSerializer(AuditedModelSerializer):
    person_id = serializers.IntegerField(source="person.id", read_only=True, default=None)
    email = serializers.EmailField(source="user.email", read_only=True)
    name_bn = serializers.CharField(source="person.name_bn", read_only=True, default="")
    name_en = serializers.CharField(source="person.name_en", read_only=True, default="")

    class Meta:
        model = Profile
        fields = ["role", "person", "person_id", "email", "name_bn", "name_en"]
