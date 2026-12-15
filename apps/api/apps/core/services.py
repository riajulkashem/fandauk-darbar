"""Cross-cutting services: audit logging."""

from .models import AuditLog


def log_audit(actor, kind, action, target=None, before=None, after=None):
    """Write an AuditLog row. `action`/`target` are {bn, en} dicts or strings."""
    def pick(value, locale):
        if isinstance(value, dict):
            return value.get(locale, "")
        return value or ""

    return AuditLog.objects.create(
        actor=actor if getattr(actor, "is_authenticated", False) else None,
        kind=kind,
        action_bn=pick(action, "bn"),
        action_en=pick(action, "en"),
        target_bn=pick(target, "bn") if target else "",
        target_en=pick(target, "en") if target else "",
        before=before,
        after=after,
    )
