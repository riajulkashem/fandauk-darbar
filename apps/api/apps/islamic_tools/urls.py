from django.urls import path

from apps.core.routing import router_urls

from .views import (
    DhikrsView,
    DhikrViewSet,
    DistrictsView,
    DistrictViewSet,
    DuasView,
    DuaViewSet,
    NisabRateViewSet,
    PrayerSettingsView,
)

urlpatterns = [
    path("settings/", PrayerSettingsView.as_view(), name="prayer-settings"),
    path("districts/", DistrictsView.as_view(), name="districts"),
    path("dhikrs/", DhikrsView.as_view(), name="dhikrs"),
    path("duas/", DuasView.as_view(), name="duas"),
    *router_urls(
        {
            "nisab-rates": NisabRateViewSet,
            "districts-db": DistrictViewSet,
            "dhikrs-db": DhikrViewSet,
            "duas-db": DuaViewSet,
        }
    ),
]
