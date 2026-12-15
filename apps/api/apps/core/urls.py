from django.urls import path

from .views import (
    AdminAuditView,
    AdminDashboardView,
    AdminInboxView,
    AdminSettingsView,
    AdminUsersView,
    health,
)

urlpatterns = [
    path("health/", health, name="health"),
    path("admin/dashboard/", AdminDashboardView.as_view(), name="admin-dashboard"),
    path("admin/inbox/", AdminInboxView.as_view(), name="admin-inbox"),
    path("admin/users/", AdminUsersView.as_view(), name="admin-users"),
    path("admin/audit/", AdminAuditView.as_view(), name="admin-audit"),
    path("admin/settings/", AdminSettingsView.as_view(), name="admin-settings"),
]
