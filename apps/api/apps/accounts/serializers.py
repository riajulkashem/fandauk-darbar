from rest_framework import serializers

from apps.core.serializers import AuditedModelSerializer, related_slug
from apps.users.permissions import actor_display_name

from .models import Fund, LedgerEntry, PeriodClose


class FundSerializer(AuditedModelSerializer):
    class Meta:
        model = Fund
        fields = ["id", "code", "name_bn", "name_en", "sort_order"]


class LedgerEntrySerializer(AuditedModelSerializer):
    recorded_by_email = serializers.EmailField(
        source="recorded_by.email", read_only=True, default=None
    )
    fund_code = related_slug("fund.code")
    recorded_by_name = serializers.SerializerMethodField()
    voucher_url = serializers.SerializerMethodField()

    def get_recorded_by_name(self, obj):
        return actor_display_name(obj.recorded_by)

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
            "reverses",
            "date",
            "verification_status",
            "approved_by",
            "voucher_url",
            "recorded_by",
            "recorded_by_email",
        ]
        read_only_fields = ["recorded_by", "reverses", "verification_status", "approved_by"]

    def get_voucher_url(self, obj):
        if not obj.voucher:
            return None
        request = self.context.get("request")
        url = obj.voucher.url
        return request.build_absolute_uri(url) if request else url


class PeriodCloseSerializer(AuditedModelSerializer):
    class Meta:
        model = PeriodClose
        fields = ["id", "year", "month", "locked_by", "locked_at"]
        read_only_fields = ["locked_by", "locked_at"]
