from rest_framework import serializers

from apps.core.serializers import AuditedModelSerializer

from .models import Donation


class DonationSerializer(AuditedModelSerializer):
    receipt_no = serializers.CharField(source="receipt.number", read_only=True, default=None)
    person_code = serializers.CharField(source="person.code", read_only=True, default=None)
    institution_slug = serializers.SlugField(source="institution.slug", read_only=True, default=None)
    project_code = serializers.SlugField(source="complex_project.code", read_only=True, default=None)
    trip_slug = serializers.SlugField(source="safar_trip.slug", read_only=True, default=None)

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
            "institution",
            "institution_slug",
            "complex_project",
            "project_code",
            "safar_trip",
            "trip_slug",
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


class PublicDonationStatusSerializer(serializers.ModelSerializer):
    """Minimal public status payload for payment-result polling by ref.

    Never exposes donor identity, mobile, email or internal IDs.
    """

    receipt_no = serializers.CharField(source="receipt.number", read_only=True, default=None)

    class Meta:
        model = Donation
        fields = [
            "transaction_ref",
            "status",
            "purpose",
            "amount",
            "receipt_no",
            "date",
            "anonymous",
        ]
        read_only_fields = fields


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
    institution_slug = serializers.CharField(required=False, allow_blank=True, default="")
    project_code = serializers.CharField(required=False, allow_blank=True, default="")
    trip_slug = serializers.CharField(required=False, allow_blank=True, default="")
