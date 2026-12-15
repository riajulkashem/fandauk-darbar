"""Donations API: public create + by-ref lookup, finance-gated admin list.

State machine: pending -> verified (receipt + ledger) | failed.
Only `services.verify_donation` may move a donation out of pending.
"""

from django.db import transaction
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.users.models import Person
from apps.users.permissions import IsFinanceReader

from .models import Donation, PaymentTransaction
from .serializers import DonationCreateSerializer, DonationSerializer
from .services import mock_provider_enabled, new_transaction_ref, verify_donation

PURPOSES = ["orphanage", "hafizi", "alia", "complex", "mahfil", "general"]

DEFAULT_BANK_DETAILS = {
    "bankName": {"bn": "[ব্যাংকের নাম যাচাই প্রয়োজন]", "en": "[Bank name to be verified]"},
    "accountName": {
        "bn": "[হিসাবের নাম যাচাই প্রয়োজন]",
        "en": "[Account name to be verified]",
    },
    "accountNo": "[0000 0000 0000]",
    "branch": {"bn": "[শাখা যাচাই প্রয়োজন]", "en": "[Branch to be verified]"},
    "verify": True,
}


class DonationViewSet(viewsets.ModelViewSet):
    queryset = Donation.objects.select_related("person", "receipt").all()
    serializer_class = DonationSerializer
    filterset_fields = ["status", "purpose", "person__code"]
    search_fields = ["transaction_ref", "donor_name_bn", "donor_name_en", "mobile"]

    def get_permissions(self):
        if self.action in ("list", "verify", "reject"):
            return [IsFinanceReader()]
        if self.action in ("create", "by_ref", "mock_complete"):
            return [AllowAny()]
        # retrieve/update/delete: staff finance only
        return [IsFinanceReader()]

    def create(self, request, *args, **kwargs):
        serializer = DonationCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data
        person = None
        if d.get("person_code") and not d["anonymous"]:
            person = Person.objects.filter(code=d["person_code"]).first()
        with transaction.atomic():
            donation = Donation.objects.create(
                person=None if d["anonymous"] else person,
                donor_name_bn="" if d["anonymous"] else (d["name"] or ""),
                donor_name_en="" if d["anonymous"] else (d["name"] or ""),
                anonymous=d["anonymous"],
                mobile="" if d["anonymous"] else (d["mobile"] or ""),
                email=d["email"] or "",
                purpose=d["purpose"],
                amount=d["amount"],
                channel_code=d["method"] or "",
                channel_bn=d["method"] or "",
                channel_en=d["method"] or "",
                transaction_ref=new_transaction_ref(),
                date=timezone.localdate(),
            )
            provider = (
                PaymentTransaction.Provider.MOCK
                if mock_provider_enabled()
                else PaymentTransaction.Provider.SHURJOPAY
            )
            PaymentTransaction.objects.create(
                donation=donation,
                provider=provider,
                provider_txn_id=donation.transaction_ref,
                payload={"source": "web-donate-form"},
            )
        out = DonationSerializer(donation).data
        return Response(out, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["get"], url_path="by-ref")
    def by_ref(self, request):
        """Public order lookup by transaction ref (the frontend order id)."""
        ref = request.query_params.get("ref", "")
        donation = Donation.objects.filter(transaction_ref=ref).first()
        if donation is None:
            return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(DonationSerializer(donation).data)

    @action(detail=False, methods=["post"], url_path="mock-complete")
    def mock_complete(self, request):
        """Dev-only mock gateway completion; server re-verifies via service."""
        if not mock_provider_enabled():
            return Response(
                {"detail": "Mock gateway is disabled."},
                status=status.HTTP_403_FORBIDDEN,
            )
        ref = request.data.get("ref") or request.query_params.get("ref", "")
        outcome = request.data.get("outcome", "success")
        donation = Donation.objects.filter(transaction_ref=ref).first()
        if donation is None:
            return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)
        txn = donation.transactions.order_by("-initiated_at").first()
        if txn and txn.provider != PaymentTransaction.Provider.MOCK:
            return Response(
                {"detail": "This order is not on the mock provider."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        verify_donation(donation, actor=request.user, success=(outcome == "success"), txn=txn)
        return Response(DonationSerializer(donation).data)

    @action(detail=True, methods=["post"])
    def verify(self, request, pk=None):
        donation = self.get_object()
        verify_donation(donation, actor=request.user, success=True)
        return Response(DonationSerializer(donation).data)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        donation = self.get_object()
        verify_donation(donation, actor=request.user, success=False)
        return Response(DonationSerializer(donation).data)


from rest_framework.views import APIView


class PurposesView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response({"purposes": PURPOSES})


class BankDetailsView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        from apps.core.models import SiteSetting

        setting = SiteSetting.objects.filter(key="bank_details").first()
        return Response(setting.value if setting and setting.value else DEFAULT_BANK_DETAILS)
