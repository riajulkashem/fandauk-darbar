from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import DhikrsView, DistrictsView, DuasView, NisabRateViewSet, PrayerSettingsView

router = DefaultRouter()
router.register("nisab-rates", NisabRateViewSet, basename="nisab-rates")

urlpatterns = [
    path("settings/", PrayerSettingsView.as_view(), name="prayer-settings"),
    path("districts/", DistrictsView.as_view(), name="districts"),
    path("dhikrs/", DhikrsView.as_view(), name="dhikrs"),
    path("duas/", DuasView.as_view(), name="duas"),
    *router.urls,
]
