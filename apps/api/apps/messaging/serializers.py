from rest_framework import serializers

from apps.core.serializers import AuditedModelSerializer, related_slug

from .models import Campaign, Contact


class ContactSerializer(AuditedModelSerializer):
    person_code = related_slug("person.code")
    name_bn = serializers.CharField(source="person.name_bn", read_only=True, default="")
    name_en = serializers.CharField(source="person.name_en", read_only=True, default="")
    mobile = serializers.CharField(source="person.mobile", read_only=True, default="")
    village_bn = serializers.CharField(source="person.village_bn", read_only=True, default="")
    village_en = serializers.CharField(source="person.village_en", read_only=True, default="")

    class Meta:
        model = Contact
        fields = [
            "id", "person", "person_code", "name_bn", "name_en", "mobile",
            "village_bn", "village_en", "channels", "opted_in",
        ]


class CampaignSerializer(AuditedModelSerializer):
    class Meta:
        model = Campaign
        fields = "__all__"
        read_only_fields = ["status", "delivered", "sent_at", "created_at"]
