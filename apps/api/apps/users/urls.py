from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    DonorDonationsView,
    DonorMembershipsView,
    DonorMeView,
    LogoutView,
    MeView,
    PersonViewSet,
    TokenLoginView,
)

router = DefaultRouter()
router.register("persons", PersonViewSet, basename="persons")

urlpatterns = [
    path("auth/token/", TokenLoginView.as_view(), name="auth-token"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
    path("donor/me/", DonorMeView.as_view(), name="donor-me"),
    path("donor/donations/", DonorDonationsView.as_view(), name="donor-donations"),
    path("donor/memberships/", DonorMembershipsView.as_view(), name="donor-memberships"),
    *router.urls,
]
