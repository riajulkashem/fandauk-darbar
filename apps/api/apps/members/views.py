"""Members API: public projects, finance-gated directory data, applications."""

import re
import secrets

from django.db import transaction
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from apps.core.services import bilingual, log_audit
from apps.core.viewsets import ActionPermissionMixin, StatusActionMixin
from apps.users.models import Person, Role
from apps.users.permissions import (
    IsEditorOrSuper,
    IsFinanceReader,
    ReadOnlyOrEditor,
    get_person,
    get_role,
)

from .models import (
    Committee,
    CommitteeMembership,
    CommitteeType,
    ComplexProject,
    Membership,
    MembershipApplication,
)
from .serializers import (
    CommitteeMembershipSerializer,
    CommitteeSerializer,
    CommitteeTypeSerializer,
    ComplexProjectSerializer,
    MembershipApplicationSerializer,
    MembershipSerializer,
)


class ComplexProjectViewSet(ActionPermissionMixin, viewsets.ModelViewSet):
    queryset = ComplexProject.objects.select_related("cover_image").all()
    serializer_class = ComplexProjectSerializer
    permission_classes_by_action = {
        "GET": [AllowAny],
        "default": [ReadOnlyOrEditor],
    }

    def get_authenticators(self):
        if self.request.method == "GET":
            return []
        return super().get_authenticators()


class CommitteeTypeViewSet(viewsets.ModelViewSet):
    queryset = CommitteeType.objects.all()
    serializer_class = CommitteeTypeSerializer
    permission_classes = [ReadOnlyOrEditor]
    lookup_field = "slug"


class MembershipViewSet(viewsets.ModelViewSet):
    queryset = Membership.objects.select_related("person", "project").all()
    serializer_class = MembershipSerializer
    permission_classes = [IsFinanceReader]
    filterset_fields = ["kind", "person__code", "project__code"]


class CommitteeViewSet(ActionPermissionMixin, viewsets.ModelViewSet):
    """Committees: finance roles see all; donors see only their own rows."""

    queryset = Committee.objects.prefetch_related("members__person").all()
    serializer_class = CommitteeSerializer
    filterset_fields = ["code"]
    permission_classes_by_action = {
        "GET": [IsAuthenticated],
        "default": [ReadOnlyOrEditor],
    }

    def get_queryset(self):
        qs = super().get_queryset()
        role = get_role(self.request.user)
        if role == Role.DONOR_MEMBER:
            person = get_person(self.request.user)
            if person:
                qs = qs.filter(members__person=person).distinct()
        return qs

    def list(self, request, *args, **kwargs):
        role = get_role(request.user)
        if role != Role.DONOR_MEMBER:
            return super().list(request, *args, **kwargs)
        # Donors get the same paginated shape as every other list;
        # only their own membership rows stay visible inside it.
        person = get_person(request.user)
        queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)
        if page is None:
            serializer = self.get_serializer(queryset, many=True)
            rows = serializer.data
        else:
            serializer = self.get_serializer(page, many=True)
            rows = serializer.data
        for row in rows:
            row["members"] = [
                m
                for m in row["members"]
                if person is not None and m["person"] == person.id
            ]
        if page is None:
            return Response(rows)
        return self.get_paginated_response(rows)


class CommitteeMembershipViewSet(viewsets.ModelViewSet):
    queryset = CommitteeMembership.objects.select_related("committee", "person").all()
    serializer_class = CommitteeMembershipSerializer
    permission_classes = [IsFinanceReader]
    filterset_fields = ["committee__code", "person__code"]


class MembershipApplicationViewSet(
    ActionPermissionMixin, StatusActionMixin, viewsets.ModelViewSet
):
    """Public apply; editor/super review (approve creates person+membership)."""

    queryset = MembershipApplication.objects.prefetch_related("projects").all()
    serializer_class = MembershipApplicationSerializer
    filterset_fields = ["status", "type"]
    http_method_names = ["get", "post", "patch", "head", "options"]
    permission_classes_by_action = {
        "create": [AllowAny],
        "default": [IsEditorOrSuper],
    }

    def get_throttles(self):
        if getattr(self, "action", None) == "create":
            self.throttle_scope = "public_form"
            return [ScopedRateThrottle()]
        return super().get_throttles()

    @transaction.atomic
    def _approve(self, app):
        code = re.sub(r"[^a-z0-9]+", "-", app.name.lower()).strip("-")[:40] or "member"
        code = f"{code}-{secrets.token_hex(2)}"
        person = (
            Person.objects.filter(mobile=app.mobile).first()
            or (Person.objects.filter(email=app.email).first() if app.email else None)
        )
        if person is None:
            person = Person.objects.create(
                code=code,
                name_bn=app.name,
                name_en=app.name,
                mobile=app.mobile,
                email=app.email,
                village_bn=app.village,
                village_en=app.village,
            )
        if app.type == MembershipApplication.Type.LIFETIME:
            Membership.objects.create(person=person, kind=Membership.Kind.LIFETIME)
            Membership.objects.create(person=person, kind=Membership.Kind.DONOR)
        else:
            Membership.objects.create(person=person, kind=Membership.Kind.DONOR)
            for project in app.projects.all():
                Membership.objects.create(
                    person=person, kind=Membership.Kind.COMPLEX, project=project
                )
        app.status = MembershipApplication.Status.APPROVED
        app.save(update_fields=["status"])
        if app.email:
            from apps.core.notifications import send_notification

            send_notification(
                recipient=app.email,
                subject="Fandauk Darbar Sharif — membership approved / সদস্যপদ অনুমোদিত",
                body=(
                    f"Dear {app.name}, your membership application has been approved. "
                    "আপনার সদস্যপদ আবেদন অনুমোদিত হয়েছে।"
                ),
                kind="membership_approved",
                ref=str(app.pk),
            )
        log_audit(
            getattr(self.request, "user", None),
            "content",
            {"bn": "সদস্যপদ আবেদন অনুমোদন করা হয়েছে", "en": "Membership application approved"},
            target=bilingual(app.name),
        )
        return person

    def perform_status_change(self, app, new_status):
        if new_status == MembershipApplication.Status.APPROVED:
            if app.status != MembershipApplication.Status.APPROVED:
                self._approve(app)
        else:
            super().perform_status_change(app, new_status)

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        return self.status_action(MembershipApplication.Status.APPROVED)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        return self.status_action(MembershipApplication.Status.REJECTED)
