"""Members API: public projects, finance-gated directory data, applications."""

import re
import secrets

from django.db import transaction
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from apps.core.services import log_audit
from apps.core.viewsets import ActionPermissionMixin, StatusActionMixin
from apps.users.models import Person, Role
from apps.users.permissions import IsFinanceReader, ReadOnlyOrEditor, get_person, get_role

from .models import (
    Committee,
    CommitteeMembership,
    ComplexProject,
    Membership,
    MembershipApplication,
)
from .serializers import (
    CommitteeSerializer,
    ComplexProjectSerializer,
    MembershipApplicationSerializer,
    MembershipSerializer,
)


class ComplexProjectViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ComplexProject.objects.all()
    serializer_class = ComplexProjectSerializer
    permission_classes = [AllowAny]
    authentication_classes = []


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
        if role == Role.DONOR_MEMBER:
            person = get_person(request.user)
            out = []
            for c in self.get_queryset():
                data = CommitteeSerializer(c).data
                data["members"] = [
                    m for m in data["members"] if person and m["person"] == person.id
                ]
                out.append(data)
            return Response(out)
        return super().list(request, *args, **kwargs)


class CommitteeMembershipViewSet(viewsets.ModelViewSet):
    queryset = CommitteeMembership.objects.select_related("committee", "person").all()
    permission_classes = [IsFinanceReader]
    filterset_fields = ["committee__code", "person__code"]

    def get_serializer_class(self):
        from .serializers import CommitteeMembershipSerializer

        return CommitteeMembershipSerializer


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
        "default": [ReadOnlyOrEditor],
    }

    @transaction.atomic
    def _approve(self, app):
        code = re.sub(r"[^a-z0-9]+", "-", app.name.lower()).strip("-")[:40] or "member"
        code = f"{code}-{secrets.token_hex(2)}"
        person, _ = Person.objects.get_or_create(
            mobile=app.mobile,
            defaults={
                "code": code,
                "name_bn": app.name,
                "name_en": app.name,
                "village_bn": app.village,
                "village_en": app.village,
            },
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
        log_audit(
            None,
            "content",
            {"bn": "সদস্যপদ আবেদন অনুমোদন করা হয়েছে", "en": "Membership application approved"},
            target={"bn": app.name, "en": app.name},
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
