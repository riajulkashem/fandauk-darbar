from rest_framework import serializers

from apps.core.serializers import AuditedModelSerializer, related_slug

from .models import (
    Committee,
    CommitteeMembership,
    CommitteeType,
    ComplexProject,
    Membership,
    MembershipApplication,
)


class ComplexProjectSerializer(AuditedModelSerializer):
    class Meta:
        model = ComplexProject
        fields = "__all__"


class MembershipSerializer(AuditedModelSerializer):
    project_code = related_slug("project.code")

    class Meta:
        model = Membership
        fields = "__all__"


class CommitteeMembershipSerializer(AuditedModelSerializer):
    person_code = related_slug("person.code")

    class Meta:
        model = CommitteeMembership
        fields = "__all__"


class CommitteeTypeSerializer(AuditedModelSerializer):
    class Meta:
        model = CommitteeType
        fields = "__all__"


class CommitteeSerializer(AuditedModelSerializer):
    type_slug = related_slug("type.slug")
    members = CommitteeMembershipSerializer(many=True, read_only=True)

    class Meta:
        model = Committee
        fields = "__all__"


class MembershipApplicationSerializer(AuditedModelSerializer):
    project_codes = serializers.SlugRelatedField(
        source="projects", many=True, read_only=True, slug_field="code"
    )

    class Meta:
        model = MembershipApplication
        fields = "__all__"
        read_only_fields = ["status", "created_at"]
