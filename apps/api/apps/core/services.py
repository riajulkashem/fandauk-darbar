"""Cross-cutting services: audit logging, bilingual payloads, settings."""

from .models import AuditLog, SiteSetting


def bilingual(bn, en=None) -> dict:
    """One {bn, en} payload; omit ``en`` when both locales share a value."""
    return {"bn": bn, "en": bn if en is None else en}


def get_setting(key, default=None):
    """SiteSetting value by key; only a *missing* row falls back.

    Stored falsy values ({}, [], False, 0, "") are intentional (e.g. an
    admin clearing a document or turning a toggle off) and must be
    returned as-is instead of resurrecting the default.
    """
    row = SiteSetting.objects.filter(key=key).first()
    return row.value if row is not None else default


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
