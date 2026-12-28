"""Accounts API: funds with computed summaries + the ledger (finance only)."""

import csv
import uuid
from decimal import Decimal, InvalidOperation
from pathlib import Path

from django.db import IntegrityError, transaction
from django.http import HttpResponse
from django.utils.dateparse import parse_date
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from apps.core.viewsets import ActionPermissionMixin
from apps.users.permissions import IsFinanceReader, IsSuperAdmin, get_role

from .models import Fund, LedgerEntry, PeriodClose
from .serializers import FundSerializer, LedgerEntrySerializer, PeriodCloseSerializer
from .services import fund_totals, post_entry


class FundViewSet(ActionPermissionMixin, viewsets.ModelViewSet):
    queryset = Fund.objects.all()
    serializer_class = FundSerializer
    # Finance roles read funds/totals; only super admins manage fund list.
    permission_classes_by_action = {
        "GET": [IsFinanceReader],
        "default": [IsSuperAdmin],
    }

    @action(detail=False, methods=["get"], url_path="summary")
    def summary(self, request):
        """Computed totals per fund — never stored (PRD/data-model rule)."""
        return Response(
            [
                {
                    "fund": t["fund"],
                    "income": str(t["income"]),
                    "expense": str(t["expense"]),
                    "balance": str(t["balance"]),
                }
                for t in fund_totals()
            ]
        )

    @action(detail=False, methods=["get"], url_path="monthly-report")
    def monthly_report(self, request):
        """Monthly summary PDF (finance only). ?month=YYYY-MM (default latest)."""
        from apps.donations.pdf import build_pdf

        month = request.query_params.get("month", "")
        qs = LedgerEntry.objects.select_related("fund").all()
        if month:
            try:
                year, mon = (int(x) for x in month.split("-"))
            except (ValueError, TypeError):
                return Response(
                    {"detail": "month must be YYYY-MM."}, status=400
                )
            qs = qs.filter(date__year=year, date__month=mon)
            label = month
        else:
            latest = qs.order_by("-date").values_list("date", flat=True).first()
            label = latest.strftime("%Y-%m") if latest else "all"
            if latest:
                qs = qs.filter(date__year=latest.year, date__month=latest.month)

        lines: list[tuple[str, int, bool]] = [
            ("ফান্দাউক দরবার শরীফ", 18, True),
            ("FANDAUK DARBAR SHARIF", 11, False),
            (f"মাসিক হিসাব প্রতিবেদন — Monthly Accounts Report: {label}", 13, False),
            ("", 12, False),
        ]
        income_total = Decimal(0)
        expense_total = Decimal(0)
        for t in fund_totals(qs):
            income_total += t["income"]
            expense_total += t["expense"]
            lines.append(
                (
                    (
                        f"{t['fund']}: income {t['income']}  expense {t['expense']}"
                        f"  balance {t['balance']}"
                    ),
                    12,
                    False,
                )
            )
        lines += [
            ("", 12, False),
            (f"মোট আয় / Total income: {income_total}", 13, True),
            (f"মোট ব্যয় / Total expense: {expense_total}", 13, True),
            (f"নিট জমা / Net balance: {income_total - expense_total}", 13, True),
            ("মোট হিসাব লেজার এন্ট্রি থেকে গণনা করা (সিস্টেম কর্তৃক তৈরি)।", 10, False),
            ("Totals computed from ledger entries (system-generated).", 10, False),
        ]
        pdf = build_pdf(lines, title=f"Monthly Report {label}")
        response = HttpResponse(pdf, content_type="application/pdf")
        response["Content-Disposition"] = f'attachment; filename="monthly-report-{label}.pdf"'
        return response


def _csv_safe(value):
    """Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)."""
    s = str(value if value is not None else "")
    if s and s[0] in ("=", "+", "-", "@", "\t", "\r"):
        return f"'{s}"
    return s


class LedgerEntryViewSet(
    ActionPermissionMixin,
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """Immutable private ledger: create/list/retrieve + reversal only."""

    queryset = LedgerEntry.objects.select_related(
        "fund", "recorded_by", "recorded_by__profile__person"
    ).all()
    serializer_class = LedgerEntrySerializer
    permission_classes = [IsFinanceReader]
    permission_classes_by_action = {
        "approve": [IsSuperAdmin],
        "default": [IsFinanceReader],
    }
    filterset_fields = ["kind", "source_type", "source_ref", "fund__code", "date", "verification_status"]
    search_fields = ["category_bn", "category_en", "description_bn", "description_en"]

    @action(detail=True, methods=["post"])
    def reverse(self, request, pk=None):
        """Post an offsetting reversal entry for an existing ledger row."""
        original = self.get_object()
        reason = str(request.data.get("reason") or "").strip()
        if not reason:
            return Response(
                {"detail": "A reason is required to reverse a ledger entry."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if original.reverses_id is not None:
            return Response(
                {"detail": "Cannot reverse a reversal entry."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if hasattr(original, "reversed_by"):
            return Response(
                {"detail": "This ledger entry has already been reversed."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        opposite_kind = (
            LedgerEntry.Kind.EXPENSE
            if original.kind == LedgerEntry.Kind.INCOME
            else LedgerEntry.Kind.INCOME
        )
        try:
            with transaction.atomic():
                reversal = post_entry(
                    fund_code=original.fund.code,
                    kind=opposite_kind,
                    amount=original.amount,
                    category={
                        "bn": f"সংশোধনী বিপরীত এন্ট্রি — {original.category_bn}",
                        "en": f"Reversal — {original.category_en}",
                    },
                    description={
                        "bn": f"এন্ট্রি #{original.id} বাতিল: {reason}",
                        "en": f"Reversal of entry #{original.id}: {reason}",
                    },
                    source_type=LedgerEntry.Source.MANUAL,
                    source_ref=f"REV-{original.id}",
                    recorded_by=request.user,
                    audit=True,
                    verification_status=original.verification_status,
                )
                reversal.reverses = original
                reversal.save(update_fields=["reverses"])
        except IntegrityError:
            return Response(
                {"detail": "This ledger entry has already been reversed."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(
            LedgerEntrySerializer(reversal).data, status=status.HTTP_201_CREATED
        )

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        """Maker-checker: super admin verifies a pending manual entry."""
        entry = self.get_object()
        entry.verification_status = LedgerEntry.Verification.VERIFIED
        entry.approved_by = request.user
        entry.save(update_fields=["verification_status", "approved_by"])
        return Response(LedgerEntrySerializer(entry).data)

    @action(
        detail=True,
        methods=["post"],
        parser_classes=[MultiPartParser, FormParser, JSONParser],
    )
    def voucher(self, request, pk=None):
        """Upload/replace the supporting voucher file for an entry."""
        entry = self.get_object()
        upload = request.FILES.get("file")
        if upload is None:
            return Response({"detail": "No file uploaded (field: file)."}, status=status.HTTP_400_BAD_REQUEST)
        if upload.size > 10 * 1024 * 1024:
            return Response({"detail": "Voucher exceeds 10 MB limit."}, status=status.HTTP_400_BAD_REQUEST)
        # Vouchers are documents, not arbitrary uploads: PDF/PNG/JPEG/WebP
        # only, signature-checked, stored under a generated name.
        ext = Path(upload.name or "").suffix.lower()
        if ext not in (".pdf", ".png", ".jpg", ".jpeg", ".webp"):
            return Response(
                {"detail": "Voucher must be a PDF, PNG, JPEG or WebP file."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        header = upload.read(16)
        upload.seek(0)
        valid_sig = header.startswith(
            (b"%PDF-", b"\xff\xd8\xff", b"\x89PNG\r\n\x1a\n")
        ) or (header[:4] == b"RIFF" and header[8:12] == b"WEBP")
        if not valid_sig:
            return Response(
                {"detail": "Voucher file signature does not match an allowed format."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        upload.name = f"{uuid.uuid4().hex}{ext}"
        entry.voucher = upload
        entry.save(update_fields=["voucher"])
        return Response(LedgerEntrySerializer(entry, context={"request": request}).data)

    @action(detail=True, methods=["get"], url_path="voucher-file")
    def voucher_file(self, request, pk=None):
        """Stream the voucher file — finance roles only.

        Raw ``/media/`` is never publicly served (a proxy exposing it
        would leak finance documents), so voucher links point here.
        """
        from apps.content.views import _serve_storage_file

        entry = self.get_object()
        if not entry.voucher:
            return Response(
                {"detail": "No voucher attached to this entry."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return _serve_storage_file(entry.voucher, request, "application/pdf", "private")

    @action(detail=False, methods=["get"])
    def export(self, request):
        """Ledger CSV export (BOM-prefixed for Excel/Bangla). Finance only."""
        response = HttpResponse(content_type="text/csv; charset=utf-8")
        response["Content-Disposition"] = 'attachment; filename="ledger.csv"'
        response.write("\ufeff")
        writer = csv.writer(response)
        writer.writerow(
            [
                "date", "fund", "kind", "category_bn", "category_en",
                "description_bn", "description_en", "amount",
                "source_type", "source_ref",
            ]
        )
        qs = self.get_queryset().select_related("fund").order_by("date", "id")
        kind_filter = request.query_params.get("kind")
        if kind_filter:
            qs = qs.filter(kind=kind_filter)
        for e in qs.iterator():
            writer.writerow(
                [
                    _csv_safe(e.date.isoformat()),
                    _csv_safe(e.fund.code),
                    _csv_safe(e.kind),
                    _csv_safe(e.category_bn),
                    _csv_safe(e.category_en),
                    _csv_safe(e.description_bn),
                    _csv_safe(e.description_en),
                    _csv_safe(str(e.amount)),
                    _csv_safe(e.source_type),
                    _csv_safe(e.source_ref),
                ]
            )
        return response

    def create(self, request, *args, **kwargs):
        # Validate here so bad fund/amount/date/kind is a 400, not a 500
        # from post_entry (post_entry itself stays the single write path).
        kind = request.data.get("kind", LedgerEntry.Kind.EXPENSE)
        if kind not in LedgerEntry.Kind.values:
            return Response({"detail": "Invalid kind."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            amount = Decimal(str(request.data.get("amount")))
        except InvalidOperation:
            return Response({"detail": "Invalid amount."}, status=status.HTTP_400_BAD_REQUEST)
        if amount <= 0:
            return Response({"detail": "Invalid amount."}, status=status.HTTP_400_BAD_REQUEST)
        fund_code = request.data.get("fund_code") or request.data.get("fund")
        try:
            if isinstance(fund_code, int):
                fund_code = Fund.objects.values_list("code", flat=True).get(id=fund_code)
        except Fund.DoesNotExist:
            fund_code = None
        if not fund_code or not Fund.objects.filter(code=fund_code).exists():
            return Response({"detail": "Unknown fund."}, status=status.HTTP_400_BAD_REQUEST)
        date_raw = request.data.get("date") or None
        date = parse_date(date_raw) if isinstance(date_raw, str) else date_raw
        if date_raw is not None and date is None:
            return Response({"detail": "Invalid date."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            # Maker-checker: accountant-recorded manual entries stay
            # pending (excluded from totals) until a super admin approves.
            is_super = get_role(request.user) == "super_admin"
            entry = post_entry(
                fund_code=fund_code,
                kind=kind,
                amount=amount,
                category={
                    "bn": request.data.get("category_bn", ""),
                    "en": request.data.get("category_en", ""),
                },
                description={
                    "bn": request.data.get("description_bn", ""),
                    "en": request.data.get("description_en", ""),
                },
                source_type=request.data.get("source_type", LedgerEntry.Source.MANUAL),
                source_ref=request.data.get("source_ref", ""),
                recorded_by=request.user,
                date=date,
                verification_status=(
                    LedgerEntry.Verification.VERIFIED
                    if is_super
                    else LedgerEntry.Verification.PENDING
                ),
            )
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(
            LedgerEntrySerializer(entry).data, status=status.HTTP_201_CREATED
        )


class PeriodCloseViewSet(ActionPermissionMixin, viewsets.ModelViewSet):
    """Closed accounting periods (super admin); finance roles may read."""

    queryset = PeriodClose.objects.all()
    serializer_class = PeriodCloseSerializer
    permission_classes_by_action = {
        "GET": [IsFinanceReader],
        "default": [IsSuperAdmin],
    }
    filterset_fields = ["year", "month"]

    def perform_create(self, serializer):
        serializer.save(locked_by=self.request.user)
