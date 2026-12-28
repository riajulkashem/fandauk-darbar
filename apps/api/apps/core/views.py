"""Core endpoints: health + admin aggregates (dashboard, inbox, users,
audit, settings). Aggregates are role-scoped server-side using the same
visibility matrix as the frontend demo (ADR 0002)."""

from collections import defaultdict
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db.models import Sum
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.http import require_GET
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import LedgerEntry
from apps.accounts.services import fund_totals
from apps.content.models import ContactMessage
from apps.donations.models import Donation
from apps.donations.services import DEFAULT_BANK_DETAILS
from apps.islamic_tools.views import prayer_payload
from apps.mahfil.models import BookingRequest, Mahfil
from apps.members.models import MembershipApplication
from apps.safar.models import SafarRegistration
from apps.users.models import Role
from apps.users.permissions import IsSuperAdmin, get_person, get_profile, get_role

from .models import AuditLog, EmailNotification, SiteSetting
from .serializers import AuditLogSerializer
from .services import bilingual, get_setting


@require_GET
def health(request):
    """Liveness probe: GET /api/v1/health/"""
    return JsonResponse({"status": "ok", "service": "fandauk-darbar-api"})


def _money(value) -> float:
    return float(value or 0)


class AdminDashboardView(APIView):
    """Role-scoped dashboard payload mirroring the frontend dashboard
    contract: finance figures only for finance roles, queue counts only
    for roles that own those queues, donor figures only for donors."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        role = get_role(request.user)
        finance = role in (Role.SUPER_ADMIN, Role.ACCOUNTANT)
        editor_like = role in (Role.SUPER_ADMIN, Role.CONTENT_EDITOR)

        funds = []
        monthly: dict[str, dict] = defaultdict(
            lambda: {"month": "", "income": Decimal(0), "expense": Decimal(0)}
        )
        total_income = total_expense = Decimal(0)
        if finance:
            for t in fund_totals():
                funds.append(
                    {
                        "fund": t["fund"],
                        "income": _money(t["income"]),
                        "expense": _money(t["expense"]),
                        "balance": _money(t["balance"]),
                    }
                )
                total_income += t["income"]
                total_expense += t["expense"]
            for row in LedgerEntry.objects.values("date", "kind").annotate(
                total=Sum("amount")
            ):
                month = row["date"].strftime("%Y-%m")
                monthly[month]["month"] = month
                if row["kind"] == "income":
                    monthly[month]["income"] += row["total"] or 0
                else:
                    monthly[month]["expense"] += row["total"] or 0
        monthly_series = [
            {"month": m["month"], "income": _money(m["income"]), "expense": _money(m["expense"])}
            for m in (monthly[k] for k in sorted(monthly))
        ]
        latest = monthly_series[-1] if monthly_series else None
        prev = monthly_series[-2] if len(monthly_series) > 1 else None

        def delta(curr, prev_v):
            if prev_v in (None, 0):
                return None
            return round(((curr - prev_v) / prev_v) * 100)

        balance_series = []
        running = 0
        for m in monthly_series:
            running += m["income"] - m["expense"]
            balance_series.append(running)

        pending_qs = Donation.objects.filter(status=Donation.Status.PENDING)
        own_qs = Donation.objects.none()
        person = get_person(request.user)
        if role == Role.DONOR_MEMBER and person:
            own_qs = Donation.objects.filter(person=person, status="verified")

        recent_ledger = []
        if finance:
            for e in LedgerEntry.objects.select_related("fund").order_by("-date", "-id")[:5]:
                recent_ledger.append(
                    {
                        "id": str(e.id),
                        "dateISO": e.date.isoformat(),
                        "fund": e.fund.code,
                        "fund_code": e.fund.code,
                        "kind": e.kind,
                        "category": bilingual(e.category_bn, e.category_en),
                        "description": bilingual(e.description_bn, e.description_en),
                        "amount": _money(e.amount),
                        "sourceType": e.source_type,
                        "sourceRef": e.source_ref,
                        "recordedById": str(e.recorded_by_id or ""),
                    }
                )

        audit_qs = (
            AuditLog.objects.select_related("actor__profile__person")
            if role == Role.SUPER_ADMIN
            else AuditLog.objects.none()
        )
        mahfils = Mahfil.objects.all()

        return Response(
            {
                "role": role,
                "pendingDonations": pending_qs.count() if finance else 0,
                "pendingDonationAmount": _money(
                    pending_qs.aggregate(s=Sum("amount"))["s"]
                ) if finance else 0,
                "pendingInbox": (
                    MembershipApplication.objects.filter(status="pending").count()
                    + SafarRegistration.objects.filter(status="pending").count()
                    + ContactMessage.objects.filter(status="new").count()
                ) if editor_like else 0,
                "pendingBookings": BookingRequest.objects.filter(
                    status="pending"
                ).count() if editor_like else 0,
                "openSlots": mahfils.filter(status="open").count(),
                "upcomingMahfils": mahfils.exclude(status="completed").count(),
                "funds": funds,
                "totalIncome": _money(total_income),
                "totalExpense": _money(total_expense),
                "balance": _money(total_income - total_expense),
                "latestMonth": latest["month"] if latest else None,
                "monthIncome": latest["income"] if latest else 0,
                "monthExpense": latest["expense"] if latest else 0,
                "monthlySeries": monthly_series,
                "prevMonth": prev,
                "incomeDeltaPct": delta(latest["income"], prev["income"]) if latest and prev else None,
                "expenseDeltaPct": delta(latest["expense"], prev["expense"]) if latest and prev else None,
                "balanceSeries": balance_series,
                "negativeFunds": [f for f in funds if f["balance"] < 0],
                "myTotalGiven": _money(own_qs.aggregate(s=Sum("amount"))["s"]) if role == Role.DONOR_MEMBER else 0,
                "myDonationCount": own_qs.count(),
                # Failed transactional emails (receipts, OTP, reviews) in
                # the last 7 days — surfaced so a broken SMTP config is
                # visible on the dashboard instead of silently swallowed.
                "failedEmails7d": EmailNotification.objects.filter(
                    status="failed",
                    created_at__gte=timezone.now() - timezone.timedelta(days=7),
                ).count(),
                "recentLedger": recent_ledger,
                "recentAudit": AuditLogSerializer(audit_qs[:5], many=True).data,
                "recentFinanceAudit": AuditLogSerializer(
                    audit_qs.filter(kind="finance")[:5], many=True
                ).data,
            }
        )


class AdminInboxView(APIView):
    """Unified review queue: membership applications, safar registrations,
    contact messages (editor + super admin)."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        role = get_role(request.user)
        if role not in (Role.SUPER_ADMIN, Role.CONTENT_EDITOR):
            return Response({"detail": "Forbidden."}, status=403)

        items = []
        for app in MembershipApplication.objects.all():
            items.append({
                "id": str(app.id), "kind": "membership",
                "status": app.status,
                "dateISO": app.created_at.date().isoformat(),
                "requester": app.name, "mobile": app.mobile,
                "title": bilingual(app.get_type_display()),
                "summary": bilingual(app.note),
                "_kind": "application", "ref_id": app.id,
            })
        for reg in SafarRegistration.objects.select_related("trip"):
            items.append({
                "id": str(reg.id), "kind": "safar",
                "status": reg.status,
                "dateISO": reg.created_at.date().isoformat(),
                "requester": reg.name, "mobile": reg.mobile,
                "title": {"bn": reg.trip.destination_bn, "en": reg.trip.destination_en},
                "summary": {"bn": reg.note, "en": reg.note},
                "_kind": "registration", "ref_id": reg.id,
            })
        for msg in ContactMessage.objects.all():
            items.append({
                "id": str(msg.id), "kind": "contact",
                "status": msg.status,
                "dateISO": msg.created_at.date().isoformat(),
                "requester": msg.name, "mobile": msg.mobile,
                "title": bilingual("যোগাযোগ বার্তা", "Contact message"),
                "summary": bilingual(msg.message),
                "_kind": "contact", "ref_id": msg.id,
            })
        items.sort(key=lambda x: x["dateISO"], reverse=True)
        from apps.core.pagination import MaxPageSizePagination

        paginator = MaxPageSizePagination()
        page = paginator.paginate_queryset(items, request, view=self)
        return paginator.get_paginated_response(page)


class AdminUsersView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        from apps.users.serializers import ProfileSerializer

        profiles = (
            get_user_model()
            .objects.select_related("profile", "profile__person")
            .order_by("email")
        )
        out = []
        for u in profiles:
            profile = get_profile(u)
            if profile:
                d = ProfileSerializer(profile).data
                name = {"bn": d["name_bn"], "en": d["name_en"]}
                role = d["role"]
                person_id = d["person_id"]
                person_code = profile.person.code if profile.person else None
            else:
                # e.g. createsuperuser accounts have no Profile yet;
                # list them with their resolved role instead of dropping.
                name = {"bn": u.email, "en": u.email}
                role = get_role(u)
                person_id = None
                person_code = None
            out.append(
                {
                    "id": str(u.id),
                    "name": name,
                    "email": u.email,
                    "role": role,
                    "status": "active" if u.is_active else "inactive",
                    "lastLoginISO": (u.last_login or u.date_joined).isoformat(),
                    "person_id": person_id,
                    "person_code": person_code,
                }
            )
        from apps.core.pagination import MaxPageSizePagination

        paginator = MaxPageSizePagination()
        page = paginator.paginate_queryset(out, request, view=self)
        return paginator.get_paginated_response(page)


class AdminAuditView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        from apps.core.pagination import MaxPageSizePagination

        qs = AuditLog.objects.select_related("actor__profile__person")
        paginator = MaxPageSizePagination()
        page = paginator.paginate_queryset(qs, request, view=self)
        return paginator.get_paginated_response(
            AuditLogSerializer(page, many=True).data
        )


class AdminSettingsView(APIView):
    """Super-admin composite: prayer/nisab + bank details + publish toggle."""

    permission_classes = [IsSuperAdmin]

    def patch(self, request):
        if "prayer" in request.data:
            return Response(
                {"detail": "Prayer settings are written via /islamic-tools/settings/."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if "bankDetails" in request.data:
            bank = request.data["bankDetails"]
            allowed = {"bankName", "accountName", "accountNo", "branch", "verify"}
            if not isinstance(bank, dict) or not set(bank) <= allowed:
                return Response(
                    {"detail": "bankDetails must contain only bankName/accountName/accountNo/branch/verify."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            SiteSetting.objects.update_or_create(
                key="bank_details", defaults={"value": bank}
            )
        if "publishTotals" in request.data:
            SiteSetting.objects.update_or_create(
                key="publish_totals",
                defaults={"value": bool(request.data["publishTotals"])},
            )
        if "officeNote" in request.data:
            SiteSetting.objects.update_or_create(
                key="office_note", defaults={"value": request.data["officeNote"]}
            )
        return self.get(request)

    def get(self, request):
        return Response(
            {
                "prayer": prayer_payload(),
                "bankDetails": get_setting("bank_details", DEFAULT_BANK_DETAILS),
                "publishTotals": bool(get_setting("publish_totals", False)),
                "officeNote": get_setting(
                    "office_note",
                    {"bn": "", "en": ""},
                ),
            }
        )
