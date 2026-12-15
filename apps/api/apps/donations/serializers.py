from rest_framework import serializers

from .models import Donation, PaymentTransaction, Receipt


class ReceiptSerializer(serializers.ModelSerializer):
    class Meta:
        model = Receipt
        fields = ["number", "issued_at"]


class PaymentTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentTransaction
        fields = [
            "id",
            "provider",
            "provider_txn_id",
            "status",
            "initiated_at",
            "verified_at",
        ]
        read_only_fields = fields


class DonationSerializer(serializers.ModelSerializer):
    receipt_no = serializers.CharField(source="receipt.number", read_only=True, default=None)
    person_code = serializers.CharField(source="person.code", read_only=True, default=None)

    class Meta:
        model = Donation
        fields = [
            "id",
            "person",
            "person_code",
            "donor_name_bn",
            "donor_name_en",
            "anonymous",
            "mobile",
            "email",
            "purpose",
            "amount",
            "channel_code",
            "channel_bn",
            "channel_en",
            "status",
            "transaction_ref",
            "receipt_no",
            "date",
            "created_at",
        ]
        read_only_fields = ["status", "transaction_ref", "date", "created_at"]


class DonationCreateSerializer(serializers.Serializer):
    """Public donation creation (stays pending until server verification)."""

    purpose = serializers.ChoiceField(choices=Donation.Purpose.choices)
    amount = serializers.DecimalField(max_digits=12, decimal_places=2)
    method = serializers.CharField(required=False, allow_blank=True, default="")
    anonymous = serializers.BooleanField(default=False)
    name = serializers.CharField(required=False, allow_blank=True, default="")
    mobile = serializers.CharField(required=False, allow_blank=True, default="")
    email = serializers.EmailField(required=False, allow_blank=True, default="")
    person_code = serializers.CharField(required=False, allow_blank=True, default="")
