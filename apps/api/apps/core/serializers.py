"""Shared serializers: the audit-log row shape and related-slug fields."""

from rest_framework import serializers

from apps.users.permissions import actor_display_name

from .models import AuditLog


def related_slug(source):
    """Read-only slug of a related object, None when the relation is empty."""
    return serializers.SlugField(source=source, read_only=True, default=None)


# Actor FKs from AuditedModel: written server-side from the current
# request (apps.core.context), never accepted from API input and not
# part of the response contract. Timestamps stay exposed as before.
AUDIT_ACTOR_FIELDS = ["created_by", "updated_by"]


class AuditedModelSerializer(serializers.ModelSerializer):
    """ModelSerializer for AuditedModel models, minus the actor fields."""

    def get_field_names(self, declared_fields, info):
        fields = super().get_field_names(declared_fields, info)
        return [name for name in fields if name not in AUDIT_ACTOR_FIELDS]


class AuditLogSerializer(serializers.ModelSerializer):
    """Audit row as consumed by the admin dashboard/audit screens."""

    id = serializers.CharField(source="id", read_only=True)
    atISO = serializers.SerializerMethodField()
    actorId = serializers.SerializerMethodField()
    actorName = serializers.SerializerMethodField()
    action = serializers.SerializerMethodField()
    target = serializers.SerializerMethodField()

    class Meta:
        model = AuditLog
        fields = ["id", "atISO", "actorId", "actorName", "action", "target", "kind"]

    def get_atISO(self, obj):
        return obj.created_at.isoformat()

    def get_actorId(self, obj):
        return str(obj.actor_id or "")

    def get_actorName(self, obj):
        return actor_display_name(obj.actor)

    def get_action(self, obj):
        return {"bn": obj.action_bn, "en": obj.action_en}

    def get_target(self, obj):
        return {"bn": obj.target_bn, "en": obj.target_en}
