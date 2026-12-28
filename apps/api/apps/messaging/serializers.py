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

    def validate_channels(self, value):
        # Free JSON would let a typo'd channel silently exclude the
        # contact from every campaign audience.
        allowed = {"sms", "whatsapp"}
        if not isinstance(value, list) or any(
            not isinstance(c, str) or c not in allowed for c in value
        ):
            raise serializers.ValidationError(
                "channels must be a list of: sms, whatsapp."
            )
        return value

    class Meta:
        model = Contact
        fields = [
            "id", "person", "person_code", "name_bn", "name_en", "mobile",
            "village_bn", "village_en", "channels", "opted_in",
        ]


class CampaignSerializer(AuditedModelSerializer):
    provider_configured = serializers.SerializerMethodField()

    class Meta:
        model = Campaign
        fields = "__all__"
        read_only_fields = ["status", "delivered", "sent_at", "created_at"]

    def get_provider_configured(self, obj):
        from django.conf import settings

        url = (
            settings.SMS_PROVIDER_URL
            if obj.channel == Campaign.Channel.SMS
            else settings.WHATSAPP_PROVIDER_URL
        )
        return bool(url)
