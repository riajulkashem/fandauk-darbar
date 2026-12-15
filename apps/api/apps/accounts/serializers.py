from rest_framework import serializers

from .models import Fund, LedgerEntry


class FundSerializer(serializers.ModelSerializer):
    class Meta:
        model = Fund
        fields = ["id", "code", "name_bn", "name_en", "sort_order"]


class LedgerEntrySerializer(serializers.ModelSerializer):
    recorded_by_email = serializers.EmailField(
        source="recorded_by.email", read_only=True, default=None
    )
    fund_code = serializers.SlugField(source="fund.code", read_only=True)
    recorded_by_name = serializers.SerializerMethodField()

    def get_recorded_by_name(self, obj):
        user = obj.recorded_by
        if user is None:
            return {"bn": "", "en": ""}
        profile = getattr(user, "profile", None)
        if profile and profile.person:
            return {"bn": profile.person.name_bn, "en": profile.person.name_en}
        return {"bn": user.email, "en": user.email}

    class Meta:
        model = LedgerEntry
        fields = [
            "id",
            "fund",
            "fund_code",
            "recorded_by_name",
            "kind",
            "category_bn",
            "category_en",
            "description_bn",
            "description_en",
            "amount",
            "source_type",
            "source_ref",
            "date",
            "recorded_by",
            "recorded_by_email",
        ]
        read_only_fields = ["recorded_by"]
