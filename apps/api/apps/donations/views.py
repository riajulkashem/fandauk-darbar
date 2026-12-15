"""Donations API: public create + by-ref lookup, finance-gated admin list.

State machine: pending -> verified (receipt + ledger) | failed.
Only `services.verify_donation` may move a donation out of pending.
"""

from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.users.models import Person
from apps.users.permissions import IsFinanceReader

from . import shurjopay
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
        if self.action == "receipt_pdf":
            from rest_framework.permissions import IsAuthenticated

            return [IsAuthenticated()]
        if self.action in ("list", "verify", "reject"):
            return [IsFinanceReader()]
        if self.action in ("create", "by_ref", "mock_complete", "initiate"):
            return [AllowAny()]
        # retrieve/update/delete: staff finance only
        return [IsFinanceReader()]

    @action(detail=True, methods=["post"])
    def initiate(self, request, pk=None):
        """Start checkout: real shurjoPay secret-pay, or the dev mock page.

        Returns {checkout_url, transaction_ref, sp_order_id}. The browser
        is redirected to checkout_url by the frontend; payment counts
        only after the callback/IPN server-side verification.
        """
        donation = self.get_object()
        frontend = settings.SITE_FRONTEND_URL
        if mock_provider_enabled():
            return Response(
                {
                    "checkout_url": f"{frontend}/donate/pay?order={donation.transaction_ref}",
                    "transaction_ref": donation.transaction_ref,
                    "sp_order_id": donation.transaction_ref,
                    "mock": True,
                }
            )
        if not shurjopay.is_configured():
            return Response(
                {"detail": "Payment gateway is not configured yet.", "code": "payment_not_configured"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        callback = (
            f"{settings.API_PUBLIC_URL}/api/v1/donations/callback/"
            f"?ref={donation.transaction_ref}"
        )
        forwarded = (request.META.get("HTTP_X_FORWARDED_FOR") or "").split(",")[0].strip()
        client_ip = forwarded or request.META.get("REMOTE_ADDR", "")
        try:
            result = shurjopay.initiate_payment(
                donation,
                return_url=callback,
                cancel_url=callback,
                client_ip=client_ip,
            )
        except shurjopay.ShurjoPayError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)
        txn, created = PaymentTransaction.objects.get_or_create(
            donation=donation,
            provider=PaymentTransaction.Provider.SHURJOPAY,
            provider_txn_id=result["sp_order_id"],
            defaults={"payload": result["raw"]},
        )
        if not created:
            txn.payload = result["raw"]
            txn.save(update_fields=["payload"])
        return Response(
            {
                "checkout_url": result["checkout_url"],
                "transaction_ref": donation.transaction_ref,
                "sp_order_id": result["sp_order_id"],
                "mock": False,
            }
        )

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

    @action(detail=True, methods=["get"], url_path="receipt-pdf")
    def receipt_pdf(self, request, pk=None):
        """Receipt PDF: finance roles, or the owning donor (token-scoped)."""
        from django.http import HttpResponse

        from apps.users.permissions import get_role

        from .pdf import build_pdf, receipt_lines

        donation = self.get_object()
        role = get_role(request.user)
        profile = getattr(request.user, "profile", None)
        is_owner = (
            profile is not None
            and donation.person_id is not None
            and profile.person_id == donation.person_id
        )
        if role not in ("super_admin", "accountant") and not is_owner:
            return Response({"detail": "Forbidden."}, status=status.HTTP_403_FORBIDDEN)
        receipt = getattr(donation, "receipt", None)
        if receipt is None:
            return Response(
                {"detail": "No receipt issued yet (donation not verified)."},
                status=status.HTTP_404_NOT_FOUND,
            )
        pdf = build_pdf(receipt_lines(donation, receipt.number), title="Donation Receipt")
        response = HttpResponse(pdf, content_type="application/pdf")
        response["Content-Disposition"] = f'attachment; filename="receipt-{receipt.number}.pdf"'
        return response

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


# ----------------------------------------------------------------------
# shurjoPay return callback + IPN: both only *trigger* server-side
# verification (POST /verification); the payload itself is never trusted.
# ----------------------------------------------------------------------
def _find_donation(params: dict) -> Donation | None:
    ref = params.get("ref") or params.get("customer_order_id") or ""
    sp_id = params.get("sp_order_id") or params.get("order_id") or ""
    donation = Donation.objects.filter(transaction_ref=ref).first() if ref else None
    if donation is None and sp_id:
        txn = PaymentTransaction.objects.filter(provider_txn_id=sp_id).first()
        donation = txn.donation if txn else None
    return donation


def _verify_from_shurjopay(donation: Donation, sp_order_id: str, actor=None) -> str:
    """Verify with shurjoPay and apply the outcome. Returns final status."""
    from decimal import Decimal, InvalidOperation

    result = shurjopay.verify_order(sp_order_id)
    txn = (
        donation.transactions.filter(provider_txn_id=sp_order_id).first()
        or donation.transactions.filter(provider=PaymentTransaction.Provider.SHURJOPAY)
        .order_by("-initiated_at")
        .first()
    )
    if txn:
        txn.payload = {**txn.payload, "verification": result}
        txn.save(update_fields=["payload"])
    if shurjopay.is_success(result):
        try:
            paid_amount = Decimal(str(result.get("amount", "")))
        except (InvalidOperation, ValueError):
            paid_amount = None
        if paid_amount is not None and paid_amount != donation.amount:
            verify_donation(donation, actor=actor, success=False, txn=txn)
            return "failed"
        verify_donation(donation, actor=actor, success=True, txn=txn)
        return "verified"
    if shurjopay.is_cancelled(result):
        verify_donation(donation, actor=actor, success=False, cancelled=True, txn=txn)
        return "cancelled"
    verify_donation(donation, actor=actor, success=False, txn=txn)
    return "failed"


def _params(request) -> dict:
    params = {}
    for source in (request.query_params, request.data if isinstance(request.data, dict) else {}):
        if hasattr(source, "dict"):
            params.update(source.dict())
        elif isinstance(source, dict):
            params.update({k: v for k, v in source.items()})
    return params


class ShurjoPayCallbackView(APIView):
    """Browser return from the shurjoPay checkout: verify, then redirect
    to the frontend result page (which re-reads status by ref)."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def _handle(self, request):
        from django.http import HttpResponseRedirect

        params = _params(request)
        donation = _find_donation(params)
        sp_id = params.get("sp_order_id") or params.get("order_id") or ""
        if donation and sp_id and shurjopay.is_configured():
            try:
                _verify_from_shurjopay(donation, sp_id)
            except shurjopay.ShurjoPayError:
                pass  # stays pending; result page shows "verification in progress"
        prefix = "/en" if params.get("locale") == "en" else ""
        ref = donation.transaction_ref if donation else params.get("ref", "")
        return HttpResponseRedirect(
            f"{settings.SITE_FRONTEND_URL}{prefix}/donate/result?order={ref}"
        )

    def get(self, request):
        return self._handle(request)

    def post(self, request):
        return self._handle(request)


class ShurjoPayIpnView(APIView):
    """Instant Payment Notification: ack with 200, verify server-side."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def _handle(self, request):
        params = _params(request)
        donation = _find_donation(params)
        if donation is None:
            return Response({"status": "ignored"}, status=status.HTTP_200_OK)
        sp_id = params.get("sp_order_id") or params.get("order_id") or ""
        txn = donation.transactions.filter(provider_txn_id=sp_id).first() if sp_id else None
        if txn:
            txn.payload = {**txn.payload, "ipn": {k: str(v) for k, v in params.items()}}
            txn.save(update_fields=["payload"])
        if sp_id and shurjopay.is_configured():
            try:
                _verify_from_shurjopay(donation, sp_id, actor=request.user)
            except shurjopay.ShurjoPayError:
                pass  # ack anyway; return-url verification is the backstop
            donation.refresh_from_db()
        return Response({"status": donation.status}, status=status.HTTP_200_OK)

    def get(self, request):
        return self._handle(request)

    def post(self, request):
        return self._handle(request)
