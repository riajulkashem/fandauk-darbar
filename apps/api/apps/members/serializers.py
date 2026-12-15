from rest_framework import serializers

from .models import (
    Committee,
    CommitteeMembership,
    ComplexProject,
    Membership,
    MembershipApplication,
)


class ComplexProjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = ComplexProject
        fields = "__all__"


class MembershipSerializer(serializers.ModelSerializer):
    project_code = serializers.SlugField(source="project.code", read_only=True, default=None)

    class Meta:
        model = Membership
        fields = "__all__"


class CommitteeMembershipSerializer(serializers.ModelSerializer):
    person_code = serializers.SlugField(source="person.code", read_only=True, default=None)

    class Meta:
        model = CommitteeMembership
        fields = "__all__"


class CommitteeSerializer(serializers.ModelSerializer):
    members = CommitteeMembershipSerializer(many=True, read_only=True)

    class Meta:
        model = Committee
        fields = "__all__"


class MembershipApplicationSerializer(serializers.ModelSerializer):
    project_codes = serializers.SlugRelatedField(
        source="projects", many=True, read_only=True, slug_field="code"
    )

    class Meta:
        model = MembershipApplication
        fields = "__all__"
        read_only_fields = ["status", "created_at"]
