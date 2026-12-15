"""Role permissions (PRD matrix), enforced server-side.

Role resolution: ``request.user.profile.role``; a superuser without a
profile is treated as super_admin. Donor members hold no staff role.
"""

from rest_framework.permissions import SAFE_METHODS, BasePermission

from .models import Role


def get_role(user) -> str | None:
    if user is None or not getattr(user, "is_authenticated", False):
        return None
    if getattr(user, "is_superuser", False):
        return Role.SUPER_ADMIN
    profile = getattr(user, "profile", None)
    return profile.role if profile else None


class HasRole(BasePermission):
    """Grant when the caller's role is in ``allowed_roles`` (or superuser)."""

    allowed_roles: tuple[str, ...] = ()

    def has_permission(self, request, view):
        role = get_role(request.user)
        return role == Role.SUPER_ADMIN or role in self.allowed_roles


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


class ReadOnlyOrEditor(HasRole):
    """Public reads; writes need content editor or super admin."""

    allowed_roles = (Role.CONTENT_EDITOR,)

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return super().has_permission(request, view)


class ReadOnlyOrFinance(HasRole):
    """Public reads; writes need accountant or super admin."""

    allowed_roles = (Role.ACCOUNTANT,)

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return super().has_permission(request, view)
