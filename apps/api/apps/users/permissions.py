"""Role permissions (PRD matrix), enforced server-side.

Role resolution: ``request.user.profile.role``; a superuser without a
profile is treated as super_admin. Donor members hold no staff role.

Also home to the profile/person lookup helpers shared across apps:
every other app reaches the linked Person through here, never by
open-coding ``getattr(user, "profile", None)`` chains.
"""

from rest_framework.permissions import SAFE_METHODS, BasePermission

from .models import Role


def get_profile(user):
    """The user's Profile, or None (anonymous / no profile / None user)."""
    if user is None:
        return None
    # A missing reverse OneToOne raises RelatedObjectDoesNotExist,
    # a subclass of AttributeError, so getattr's default catches it.
    return getattr(user, "profile", None)


def get_person(user):
    """The Person linked to the user's profile, or None."""
    profile = get_profile(user)
    return profile.person if profile else None


def actor_display_name(user) -> dict:
    """{bn, en} display name for audit/ledger attribution: the linked
    person's name when present, else the user email, else blank."""
    person = get_person(user)
    if person is not None:
        return {"bn": person.name_bn, "en": person.name_en}
    email = getattr(user, "email", "") if user else ""
    return {"bn": email, "en": email}


def get_role(user) -> str | None:
    if user is None or not getattr(user, "is_authenticated", False):
        return None
    if getattr(user, "is_superuser", False):
        return Role.SUPER_ADMIN
    profile = get_profile(user)
    return profile.role if profile else None


def get_all_roles(user) -> tuple[str, ...]:
    """Primary role plus any secondary roles (multi-role profiles)."""
    if user is None or not getattr(user, "is_authenticated", False):
        return ()
    if getattr(user, "is_superuser", False):
        return (Role.SUPER_ADMIN,)
    profile = get_profile(user)
    if profile is None:
        return ()
    roles = [profile.role]
    for extra in profile.secondary_roles or []:
        if extra in Role.values and extra not in roles:
            roles.append(extra)
    return tuple(roles)


class HasRole(BasePermission):
    """Grant when the caller's role is in ``allowed_roles`` (or superuser)."""

    allowed_roles: tuple[str, ...] = ()

    def has_permission(self, request, view):
        roles = get_all_roles(request.user)
        return Role.SUPER_ADMIN in roles or any(r in self.allowed_roles for r in roles)


class IsSuperAdmin(HasRole):
    allowed_roles = ()


class IsAccountantOrSuper(HasRole):
    allowed_roles = (Role.ACCOUNTANT,)


class IsEditorOrSuper(HasRole):
    allowed_roles = (Role.CONTENT_EDITOR,)


class IsFinanceReader(HasRole):
    """Read finance data (also used for writes in finance modules)."""

    allowed_roles = (Role.ACCOUNTANT,)


class IsStaffRole(HasRole):
    allowed_roles = (Role.ACCOUNTANT, Role.CONTENT_EDITOR, Role.DONOR_MEMBER)


class ReadOnlyOrRole(HasRole):
    """Public reads; writes need a role from ``allowed_roles``."""

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return super().has_permission(request, view)


class ReadOnlyOrEditor(ReadOnlyOrRole):
    """Public reads; writes need content editor or super admin."""

    allowed_roles = (Role.CONTENT_EDITOR,)


class ReadOnlyOrFinance(ReadOnlyOrRole):
    """Public reads; writes need accountant or super admin."""

    allowed_roles = (Role.ACCOUNTANT,)
