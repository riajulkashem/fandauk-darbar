"""Institutions API: public profiles; finance aggregates are finance-only."""

from django.db.models import Sum
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.accounts.models import LedgerEntry
from apps.users.permissions import IsFinanceReader, ReadOnlyOrEditor

from .models import Institution
from .serializers import InstitutionSerializer


class InstitutionViewSet(viewsets.ModelViewSet):
    queryset = Institution.objects.all()
    serializer_class = InstitutionSerializer
    lookup_field = "slug"

    def get_permissions(self):
        # getattr: DRF calls get_authenticators() during
        # initialize_request, before ViewSetMixin sets self.action —
        # touching self.action there raises AttributeError (500).
        if getattr(self, "action", None) == "finance":
            return [IsFinanceReader()]
        if self.request.method == "GET":
            return [AllowAny()]
        return [ReadOnlyOrEditor()]

    # No get_authenticators override: default authenticators do not
    # force login (anonymous passes through), and permissions above
    # decide access. Returning [] here previously also made every
    # write anonymous, so editors could never create/update.

    @action(detail=True, methods=["get"])
    def finance(self, request, slug=None):
        """Income/expense computed from ledger rows posted by this institution.

        Latest month present in its ledger rows defines "this month";
        that calendar year defines "this year". Totals therefore always
        match the recorded transactions (PRD success criteria).
        """
        institution = self.get_object()
        qs = LedgerEntry.objects.filter(
            source_type=LedgerEntry.Source.INSTITUTION, source_ref=institution.slug
        )
        latest = qs.order_by("-date").values_list("date", flat=True).first()
        if latest is None:
            return Response(
                {
                    "slug": institution.slug,
                    "month": None,
                    "income_month": "0.00",
                    "expense_month": "0.00",
                    "income_year": "0.00",
                    "expense_year": "0.00",
                }
            )

        def agg(q):
            row = q.values("kind").annotate(total=Sum("amount"))
            by_kind = {r["kind"]: str(r["total"] or 0) for r in row}
            return by_kind.get("income", "0.00"), by_kind.get("expense", "0.00")

        income_month, expense_month = agg(
            qs.filter(date__year=latest.year, date__month=latest.month)
        )
        income_year, expense_year = agg(qs.filter(date__year=latest.year))
        return Response(
            {
                "slug": institution.slug,
                "month": latest.strftime("%Y-%m"),
                "income_month": income_month,
                "expense_month": expense_month,
                "income_year": income_year,
                "expense_year": expense_year,
            }
        )
