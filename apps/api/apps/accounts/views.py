"""Accounts API: funds with computed summaries + the ledger (finance only)."""

from django.db.models import Q, Sum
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


class LedgerEntryViewSet(viewsets.ModelViewSet):
    """Private ledger: accountant + super admin only, writes audit-logged."""

    queryset = LedgerEntry.objects.select_related("fund", "recorded_by").all()
    serializer_class = LedgerEntrySerializer
    permission_classes = [IsFinanceReader]
    filterset_fields = ["kind", "source_type", "source_ref", "fund__code", "date"]
    search_fields = ["category_bn", "category_en", "description_bn", "description_en"]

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
