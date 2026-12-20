"""Shared viewset mixins: declarative permissions, status transitions."""

from rest_framework.response import Response


class ActionPermissionMixin:
    """Per-action / per-method permissions declared as data.

    ``permission_classes_by_action`` maps an action name, an HTTP
    method, or ``"default"`` to permission classes; lookup order is
    action, then method, then default, then ``permission_classes``.

    ``getattr(self, "action", None)`` is load-bearing: DRF calls
    ``get_authenticators()`` (which calls ``get_permissions()``)
    during ``initialize_request``, before ViewSetMixin sets
    ``self.action`` — touching it unguarded raises AttributeError.
    """

    permission_classes_by_action: dict = {}

    def get_permissions(self):
        mapping = self.permission_classes_by_action
        classes = mapping.get(getattr(self, "action", None))
        if classes is None:
            classes = mapping.get(self.request.method)
        if classes is None:
            classes = mapping.get("default", self.permission_classes)
        return [permission() for permission in classes]


class StatusActionMixin:
    """Template for POST actions that move an object to a new status.

    The default change is ``setattr`` + ``save(update_fields=...)``;
    override :meth:`perform_status_change` when a transition carries
    side effects (ledger posting, related-object updates, ...).
    """

    status_field = "status"

    def perform_status_change(self, obj, new_status):
        setattr(obj, self.status_field, new_status)
        obj.save(update_fields=[self.status_field])

    def status_action(self, new_status):
        obj = self.get_object()
        self.perform_status_change(obj, new_status)
        return Response(self.get_serializer(obj).data)
