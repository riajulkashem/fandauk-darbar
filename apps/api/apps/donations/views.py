"""Donations API: public create + by-ref lookup, finance-gated admin list.

State machine: pending -> verified (receipt + ledger) | failed.
Only `services.verify_donation` may move a donation out of pending.
"""

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import transaction
from django.http import HttpResponse, HttpResponseRedirect
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from apps.core.services import get_setting, log_audit
from apps.core.viewsets import ActionPermissionMixin, StatusActionMixin
from apps.users.models import Person
from apps.users.permissions import IsFinanceReader, get_person, get_role

from . import shurjopay
from .models import Donation, PaymentTransaction
from .pdf import build_pdf, receipt_lines
from .serializers import (
    DonationCreateSerializer,
    DonationSerializer,
    PublicDonationStatusSerializer,
)
from .services import (
    DEFAULT_BANK_DETAILS,
    mock_provider_enabled,
    new_transaction_ref,
    normalize_channel,
    verify_donation,
)

PURPOSES = ["orphanage", "hafizi", "alia", "complex", "mahfil", "safar", "general"]


class DonationViewSet(
    ActionPermissionMixin, StatusActionMixin, viewsets.ModelViewSet
):
    queryset = Donation.objects.select_related("person", "receipt").all()
    serializer_class = DonationSerializer
    throttle_scope = None
    filterset_fields = ["status", "purpose", "person__code"]
    search_fields = ["transaction_ref", "donor_name_bn", "donor_name_en", "mobile"]
    # retrieve/update/delete fall through to the finance-only default.
    permission_classes_by_action = {
        "receipt_pdf": [IsAuthenticated],
        "list": [IsFinanceReader],
        "verify": [IsFinanceReader],
        "reject": [IsFinanceReader],
        "create": [AllowAny],
        "by_ref": [AllowAny],
        "mock_complete": [AllowAny],
        "initiate": [AllowAny],
        "default": [IsFinanceReader],
    }

    @action(
        detail=True,
        methods=["post"],
        throttle_classes=[ScopedRateThrottle],
        throttle_scope="donation_initiate",
    )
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
        # Fail fast when no gateway can take payment — never persist an
        # orphaned pending donation that initiate() will only 503 on.
        if not mock_provider_enabled() and not shurjopay.is_configured():
            return Response(
                {"detail": "Payment gateway is not configured yet.", "code": "payment_not_configured"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        serializer = DonationCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data
        person = None
        if not d["anonymous"] and request.user.is_authenticated:
            if get_role(request.user) in ("super_admin", "accountant"):
                if d.get("person_code"):
                    person = Person.objects.filter(code=d["person_code"]).first()
            else:
                person = get_person(request.user)
        # Optional target resolution (campaigns): institution / complex
        # project / safar trip by slug. Unknown slugs are rejected —
        # silently donating to the general fund hides broken links.
        institution = complex_project = safar_trip = None
        if d.get("institution_slug"):
            from apps.institutions.models import Institution

            institution = Institution.objects.filter(slug=d["institution_slug"]).first()
            if institution is None:
                return Response({"detail": "Unknown institution."}, status=status.HTTP_400_BAD_REQUEST)
        if d.get("project_code"):
            from apps.members.models import ComplexProject

            complex_project = ComplexProject.objects.filter(code=d["project_code"]).first()
            if complex_project is None:
                return Response({"detail": "Unknown project."}, status=status.HTTP_400_BAD_REQUEST)
        if d.get("trip_slug"):
            from apps.safar.models import SafarTrip

            safar_trip = SafarTrip.objects.filter(slug=d["trip_slug"]).first()
            if safar_trip is None:
                return Response({"detail": "Unknown safar trip."}, status=status.HTTP_400_BAD_REQUEST)
        channel_code, channel_bn, channel_en = normalize_channel(d["method"] or "")
        with transaction.atomic():
            donation = Donation.objects.create(
                person=None if d["anonymous"] else person,
                donor_name_bn="" if d["anonymous"] else (d["name"] or ""),
                donor_name_en="" if d["anonymous"] else (d["name"] or ""),
                anonymous=d["anonymous"],
                institution=institution,
                complex_project=complex_project,
                safar_trip=safar_trip,
                mobile="" if d["anonymous"] else (d["mobile"] or ""),
                email=d["email"] or "",
                purpose=d["purpose"],
                amount=d["amount"],
                channel_code=channel_code,
                channel_bn=channel_bn,
                channel_en=channel_en,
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

    @action(
        detail=False,
        methods=["get"],
        url_path="by-ref",
        throttle_classes=[ScopedRateThrottle],
        throttle_scope="donation_by_ref",
    )
    def by_ref(self, request):
        """Public order lookup by transaction ref (minimal non-PII payload)."""
        ref = request.query_params.get("ref", "")
        donation = (
            Donation.objects.select_related("receipt")
            .filter(transaction_ref=ref)
            .first()
        )
        if donation is None:
            return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(PublicDonationStatusSerializer(donation).data)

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
        try:
            verify_donation(donation, actor=request.user, success=(outcome == "success"), txn=txn)
        except ValidationError:
            log_audit(
                request.user,
                "finance",
                {
                    "bn": "যাচাইকৃত দানের পর বিলম্বিত ব্যর্থতা সংকেত উপেক্ষা করা হয়েছে",
                    "en": "late failure signal ignored",
                },
                target={"bn": donation.transaction_ref, "en": donation.transaction_ref},
                after={"donation_id": donation.id, "outcome": outcome},
            )
            return Response(
                {"detail": "Donation is already verified; late failure signal ignored."},
                status=status.HTTP_409_CONFLICT,
            )
        return Response(DonationSerializer(donation).data)

    @action(detail=True, methods=["get"], url_path="receipt-pdf")
    def receipt_pdf(self, request, pk=None):
        """Receipt PDF: finance roles, or the owning donor (token-scoped)."""
        donation = self.get_object()
        role = get_role(request.user)
        person = get_person(request.user)
        is_owner = (
            person is not None
            and donation.person_id is not None
            and person.id == donation.person_id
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

    def perform_status_change(self, donation, new_status):
        try:
            verify_donation(
                donation,
                actor=self.request.user,
                success=new_status == Donation.Status.VERIFIED,
            )
        except ValidationError as exc:
            from rest_framework.exceptions import ValidationError as DRFValidationError

            raise DRFValidationError({"detail": exc.messages[0]}) from exc

    @action(detail=True, methods=["post"])
    def verify(self, request, pk=None):
        return self.status_action(Donation.Status.VERIFIED)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        return self.status_action(Donation.Status.FAILED)


from rest_framework.views import APIView


class CampaignsView(APIView):
    """Public campaign progress: complex projects with goals + safar trips."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        from django.db.models import Q, Sum

        from apps.members.models import ComplexProject
        from apps.safar.models import SafarTrip

        campaigns = []
        projects = (
            ComplexProject.objects.filter(goal_amount__isnull=False)
            .annotate(
                raised=Sum(
                    "donations__amount",
                    filter=Q(donations__status=Donation.Status.VERIFIED),
                )
            )
            .order_by("deadline", "id")
        )
        for proj in projects:
            raised = proj.raised or 0
            campaigns.append(
                {
                    "type": "complex_project",
                    "code": proj.code,
                    "name": {"bn": proj.name_bn, "en": proj.name_en},
                    "goal": str(proj.goal_amount),
                    "raised": str(raised),
                    "percent": float(raised * 100 / proj.goal_amount) if proj.goal_amount else 0,
                    "deadline": proj.deadline.isoformat() if proj.deadline else None,
                    "donate_url": f"/donate?purpose=complex&project={proj.code}",
                }
            )
        trips = SafarTrip.objects.filter(status="upcoming").order_by("start_date", "id")
        for trip in trips:
            goal = trip.cost_amount
            raised = trip.participants.aggregate(s=Sum("paid"))["s"] or 0
            campaigns.append(
                {
                    "type": "safar",
                    "code": trip.slug,
                    "slug": trip.slug,
                    "name": {"bn": trip.destination_bn, "en": trip.destination_en},
                    "goal": str(goal) if goal else None,
                    "raised": str(raised),
                    "percent": float(raised * 100 / goal) if goal else 0,
                    "deadline": trip.start_date.isoformat() if trip.start_date else None,
                    "donate_url": f"/donate?purpose=safar&trip={trip.slug}",
                }
            )
        return Response({"campaigns": campaigns})


class PurposesView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response({"purposes": PURPOSES})


class BankDetailsView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        stored = get_setting("bank_details", None)
        if not stored:
            return Response(DEFAULT_BANK_DETAILS)
        return Response({**stored, "configured": True})


# ----------------------------------------------------------------------
# shurjoPay return callback + IPN: both only *trigger* server-side
# verification (POST /verification); the payload itself is never trusted.
# ----------------------------------------------------------------------
def _find_donation(params: dict) -> Donation | None:
    ref = params.get("ref") or params.get("customer_order_id") or ""
    sp_id = params.get("sp_order_id") or params.get("order_id") or ""
    donation = (
        Donation.objects.filter(transaction_ref=ref).order_by("id").first()
        if ref
        else None
    )
    if donation is None and sp_id:
        txn = (
            PaymentTransaction.objects.filter(provider_txn_id=sp_id)
            .order_by("id")
            .select_related("donation")
            .first()
        )
        donation = txn.donation if txn else None
    return donation


def _apply_late_failure_guard(donation: Donation, *, actor=None, txn=None, cancelled=False) -> str:
    try:
        verify_donation(donation, actor=actor, success=False, cancelled=cancelled, txn=txn)
    except ValidationError:
        log_audit(
            actor,
            "finance",
            {
                "bn": "যাচাইকৃত দানের পর বিলম্বিত ব্যর্থতা সংকেত উপেক্ষা করা হয়েছে",
                "en": "late failure signal ignored",
            },
            target={"bn": donation.transaction_ref, "en": donation.transaction_ref},
            after={"donation_id": donation.id, "cancelled": cancelled},
        )
        return "verified"
    return "cancelled" if cancelled else "failed"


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
        raw_amount = result.get("amount")
        try:
            paid_amount = (
                Decimal(str(raw_amount)) if raw_amount not in (None, "") else None
            )
        except (InvalidOperation, ValueError):
            paid_amount = None
        if paid_amount is None or paid_amount != donation.amount:
            log_audit(
                actor,
                "finance",
                {
                    "bn": "shurjoPay টাকার অংক মিলেনি বা পাওয়া যায়নি — দান ব্যর্থ",
                    "en": "shurjoPay amount missing or mismatched — donation failed",
                },
                target={"bn": donation.transaction_ref, "en": donation.transaction_ref},
                after={
                    "donation_id": donation.id,
                    "expected": str(donation.amount),
                    "received": str(raw_amount),
                },
            )
            return _apply_late_failure_guard(donation, actor=actor, txn=txn)
        verify_donation(donation, actor=actor, success=True, txn=txn)
        return "verified"
    if shurjopay.is_cancelled(result):
        return _apply_late_failure_guard(donation, actor=actor, txn=txn, cancelled=True)
    return _apply_late_failure_guard(donation, actor=actor, txn=txn)


def _params(request) -> dict:
    params = {}
    for source in (request.query_params, request.data if isinstance(request.data, dict) else {}):
        if hasattr(source, "dict"):
            params.update(source.dict())
        elif isinstance(source, dict):
            params.update({k: v for k, v in source.items()})
    return params


class _ShurjoPayWebhookView(APIView):
    """Shared webhook shell: GET and POST both dispatch to ``_handle``."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return self._handle(request)

    def post(self, request):
        return self._handle(request)

    def _handle(self, request):
        raise NotImplementedError


class ShurjoPayCallbackView(_ShurjoPayWebhookView):
    """Browser return from the shurjoPay checkout: verify, then redirect
    to the frontend result page (which re-reads status by ref)."""

    def _handle(self, request):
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


class ShurjoPayIpnView(_ShurjoPayWebhookView):
    """Instant Payment Notification: ack with 200, verify server-side."""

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
