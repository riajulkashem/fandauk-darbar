"""Core endpoints: health + admin aggregates (dashboard, inbox, users,
audit, settings). Aggregates are role-scoped server-side using the same
visibility matrix as the frontend demo (ADR 0002)."""

from collections import defaultdict
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db.models import Sum
from django.http import JsonResponse
from django.views.decorators.http import require_GET
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import Fund, LedgerEntry
from apps.content.models import ContactMessage
from apps.donations.models import Donation
from apps.islamic_tools.views import prayer_payload
from apps.mahfil.models import BookingRequest, Mahfil
from apps.members.models import MembershipApplication
from apps.safar.models import SafarRegistration
from apps.users.models import Role
from apps.users.permissions import IsSuperAdmin, get_role

from .models import AuditLog, SiteSetting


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
            for fund in Fund.objects.order_by("sort_order", "code"):
                inc = fund.entries.filter(kind="income").aggregate(s=Sum("amount"))["s"] or 0
                exp = fund.entries.filter(kind="expense").aggregate(s=Sum("amount"))["s"] or 0
                funds.append(
                    {"fund": fund.code, "income": _money(inc), "expense": _money(exp),
                     "balance": _money(inc - exp)}
                )
                total_income += inc
                total_expense += exp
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
        profile = getattr(request.user, "profile", None)
        if role == Role.DONOR_MEMBER and profile and profile.person:
            own_qs = Donation.objects.filter(person=profile.person, status="verified")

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
                        "category": {"bn": e.category_bn, "en": e.category_en},
                        "description": {"bn": e.description_bn, "en": e.description_en},
                        "amount": _money(e.amount),
                        "sourceType": e.source_type,
                        "sourceRef": e.source_ref,
                        "recordedById": str(e.recorded_by_id or ""),
                    }
                )

        def audit_rows(qs):
            out = []
            for a in qs.select_related("actor", "actor__profile", "actor__profile__person"):
                actor_name = {"bn": "", "en": ""}
                if a.actor is not None:
                    profile = getattr(a.actor, "profile", None)
                    if profile and profile.person:
                        actor_name = {
                            "bn": profile.person.name_bn,
                            "en": profile.person.name_en,
                        }
                    else:
                        actor_name = {"bn": a.actor.email, "en": a.actor.email}
                out.append(
                    {
                        "id": str(a.id),
                        "atISO": a.created_at.isoformat(),
                        "actorId": str(a.actor_id or ""),
                        "actorName": actor_name,
                        "action": {"bn": a.action_bn, "en": a.action_en},
                        "target": {"bn": a.target_bn, "en": a.target_en},
                        "kind": a.kind,
                    }
                )
            return out

        audit_qs = AuditLog.objects.all() if finance else AuditLog.objects.none()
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
                "recentLedger": recent_ledger,
                "recentAudit": audit_rows(audit_qs[:5]),
                "recentFinanceAudit": audit_rows(audit_qs.filter(kind="finance")[:5]),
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
                "title": {"bn": app.get_type_display(), "en": app.get_type_display()},
                "summary": {"bn": app.note, "en": app.note},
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
                "title": {"bn": "যোগাযোগ বার্তা", "en": "Contact message"},
                "summary": {"bn": msg.message, "en": msg.message},
                "_kind": "contact", "ref_id": msg.id,
            })
        items.sort(key=lambda x: x["dateISO"], reverse=True)
        return Response(items)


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
            if not hasattr(u, "profile"):
                continue
            d = ProfileSerializer(u.profile).data
            out.append(
                {
                    "id": str(u.id),
                    "name": {"bn": d["name_bn"], "en": d["name_en"]},
                    "email": u.email,
                    "role": d["role"],
                    "status": "active" if u.is_active else "inactive",
                    "lastLoginISO": (u.last_login or u.date_joined).isoformat(),
                    "person_id": d["person_id"],
                    "person_code": (
                        u.profile.person.code
                        if hasattr(u, "profile") and u.profile.person
                        else None
                    ),
                }
            )
        return Response(out)


class AdminAuditView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        role = get_role(request.user)
        if role not in (Role.SUPER_ADMIN, Role.ACCOUNTANT):
            return Response({"detail": "Forbidden."}, status=403)
        out = []
        for a in AuditLog.objects.select_related("actor")[:100]:
            out.append(
                {
                    "id": str(a.id),
                    "atISO": a.created_at.isoformat(),
                    "actorId": str(a.actor_id or ""),
                    "actorName": (
                        {"bn": a.actor.profile.person.name_bn, "en": a.actor.profile.person.name_en}
                        if a.actor and hasattr(a.actor, "profile") and a.actor.profile.person
                        else {"bn": a.actor.email if a.actor else "", "en": a.actor.email if a.actor else ""}
                    ),
                    "action": {"bn": a.action_bn, "en": a.action_en},
                    "target": {"bn": a.target_bn, "en": a.target_en},
                    "kind": a.kind,
                }
            )
        return Response(out)


class AdminSettingsView(APIView):
    """Super-admin composite: prayer/nisab + bank details + publish toggle."""

    permission_classes = [IsSuperAdmin]

    def patch(self, request):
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
        def setting(key, default):
            row = SiteSetting.objects.filter(key=key).first()
            return row.value if row and row.value else default

        return Response(
            {
                "prayer": prayer_payload(),
                "bankDetails": setting(
                    "bank_details",
                    {
                        "bankName": {"bn": "[ব্যাংকের নাম যাচাই প্রয়োজন]", "en": "[Bank name to be verified]"},
                        "accountName": {"bn": "[হিসাবের নাম যাচাই প্রয়োজন]", "en": "[Account name to be verified]"},
                        "accountNo": "[0000 0000 0000]",
                        "branch": {"bn": "[শাখা যাচাই প্রয়োজন]", "en": "[Branch to be verified]"},
                        "verify": True,
                    },
                ),
                "publishTotals": bool(setting("publish_totals", False)),
                "officeNote": setting(
                    "office_note",
                    {"bn": "[কার্যালয়ের সময় ও ফোন যাচাই প্রয়োজন]", "en": "[Office hours & phone to be verified]"},
                ),
            }
        )
