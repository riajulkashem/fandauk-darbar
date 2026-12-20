"""Django admin registration for every local model.

Centralized here (instead of a boilerplate block in each app's
admin.py) so new models are covered automatically: every concrete
model of every ``apps.*`` app is registered on autodiscover.
AuditedModel subclasses get read-only audit fields; AuditLog is
immutable. Per-app admin.py files only carry a pointer comment.
"""

from django.apps import apps
from django.contrib import admin

from .models import AuditedModel, AuditLog


class AuditedModelAdmin(admin.ModelAdmin):
    readonly_fields = ["created_at", "updated_at", "created_by", "updated_by"]


class ImmutableModelAdmin(admin.ModelAdmin):
    """Append/change/delete disabled; every field read-only."""

    def get_readonly_fields(self, request, obj=None):
        return [field.name for field in self.model._meta.fields]

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


class ReceiptCounterAdmin(ImmutableModelAdmin):
    """The sequence only moves forward via next_receipt_number()."""

    readonly_fields = AuditedModelAdmin.readonly_fields + ["year", "last_number"]


READ_ONLY_MODELS = {
    ("core", "auditlog"),
    ("donations", "donation"),
    ("donations", "paymenttransaction"),
    ("donations", "receipt"),
    ("accounts", "ledgerentry"),
}

for app_config in apps.get_app_configs():
    if not app_config.name.startswith("apps."):
        continue
    for model in app_config.get_models():
        if admin.site.is_registered(model):
            continue
        key = (model._meta.app_label, model._meta.model_name)
        if key == ("donations", "receiptcounter"):
            admin.site.register(model, ReceiptCounterAdmin)
        elif issubclass(model, AuditLog) or key in READ_ONLY_MODELS:
            admin.site.register(model, ImmutableModelAdmin)
        elif issubclass(model, AuditedModel):
            admin.site.register(model, AuditedModelAdmin)
        else:
            admin.site.register(model)
