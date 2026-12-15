"""Accounts API: funds with computed summaries + the ledger (finance only)."""

import csv
from decimal import Decimal

from django.db.models import Q, Sum
from django.http import HttpResponse
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.users.permissions import IsFinanceReader

from .models import Fund, LedgerEntry
from .serializers import FundSerializer, LedgerEntrySerializer
from .services import post_entry


class FundViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Fund.objects.all()
    serializer_class = FundSerializer
    permission_classes = [IsFinanceReader]

    @action(detail=False, methods=["get"], url_path="summary")
    def summary(self, request):
        """Computed totals per fund — never stored (PRD/data-model rule)."""
        rows = (
            Fund.objects.annotate(
                inc=Sum(
                    "entries__amount", filter=Q(entries__kind=LedgerEntry.Kind.INCOME)
                ),
                exp=Sum(
                    "entries__amount", filter=Q(entries__kind=LedgerEntry.Kind.EXPENSE)
                ),
            )
            .order_by("sort_order", "code")
            .values("code", "inc", "exp")
        )
        out = []
        for r in rows:
            inc = r["inc"] or 0
            exp = r["exp"] or 0
            out.append(
                {
                    "fund": r["code"],
                    "income": str(inc),
                    "expense": str(exp),
                    "balance": str(inc - exp),
                }
            )
        return Response(out)

    @action(detail=False, methods=["get"], url_path="monthly-report")
    def monthly_report(self, request):
        """Monthly summary PDF (finance only). ?month=YYYY-MM (default latest)."""
        from django.http import HttpResponse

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
            ("FANDAUK DARBAR SHARIF", 18, True),
            (f"Monthly Accounts Report - {label}", 14, False),
            ("", 12, False),
        ]
        income_total = Decimal(0)
        expense_total = Decimal(0)
        for fund in Fund.objects.order_by("sort_order", "code"):
            inc = qs.filter(fund=fund, kind="income").aggregate(s=Sum("amount"))["s"] or 0
            exp = qs.filter(fund=fund, kind="expense").aggregate(s=Sum("amount"))["s"] or 0
            income_total += inc
            expense_total += exp
            lines.append(
                (f"{fund.code}: income {inc}  expense {exp}  balance {inc - exp}", 12, False)
            )
        lines += [
            ("", 12, False),
            (f"Total income: {income_total}", 13, True),
            (f"Total expense: {expense_total}", 13, True),
            (f"Net balance: {income_total - expense_total}", 13, True),
            ("Totals computed from ledger entries (system-generated).", 11, False),
        ]
        pdf = build_pdf(lines, title=f"Monthly Report {label}")
        response = HttpResponse(pdf, content_type="application/pdf")
        response["Content-Disposition"] = f'attachment; filename="monthly-report-{label}.pdf"'
        return response


class LedgerEntryViewSet(viewsets.ModelViewSet):
    """Private ledger: accountant + super admin only, writes audit-logged."""

    queryset = LedgerEntry.objects.select_related("fund", "recorded_by").all()
    serializer_class = LedgerEntrySerializer
    permission_classes = [IsFinanceReader]
    filterset_fields = ["kind", "source_type", "source_ref", "fund__code", "date"]
    search_fields = ["category_bn", "category_en", "description_bn", "description_en"]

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
                    e.date.isoformat(), e.fund.code, e.kind,
                    e.category_bn, e.category_en,
                    e.description_bn, e.description_en,
                    str(e.amount), e.source_type, e.source_ref,
                ]
            )
        return response

    def create(self, request, *args, **kwargs):
        fund_code = request.data.get("fund_code") or request.data.get("fund")
        if isinstance(fund_code, int):
            fund_code = Fund.objects.values_list("code", flat=True).get(id=fund_code)
        entry = post_entry(
            fund_code=fund_code,
            kind=request.data.get("kind", LedgerEntry.Kind.EXPENSE),
            amount=request.data.get("amount"),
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
            date=request.data.get("date") or None,
        )
        return Response(
            LedgerEntrySerializer(entry).data, status=status.HTTP_201_CREATED
        )
