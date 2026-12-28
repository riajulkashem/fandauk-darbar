from django.conf import settings
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

api_patterns = [
    path("", include("apps.core.urls")),
    path("", include("apps.users.urls")),
    path("content/", include("apps.content.urls")),
    path("mahfil/", include("apps.mahfil.urls")),
    path("donations/", include("apps.donations.urls")),
    path("accounts/", include("apps.accounts.urls")),
    path("members/", include("apps.members.urls")),
    path("safar/", include("apps.safar.urls")),
    path("activities/", include("apps.activities.urls")),
    path("institutions/", include("apps.institutions.urls")),
    path("messaging/", include("apps.messaging.urls")),
    path("islamic-tools/", include("apps.islamic_tools.urls")),
]

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/", include(api_patterns)),
]

# OpenAPI schema + Swagger UI only outside production (DEBUG off hides
# the public API contract surface).
if settings.DEBUG:
    urlpatterns += [
        path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
        path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    ]
