from django.urls import path

from apps.core.routing import router_urls

from .views import (
    ChangePasswordView,
    DonorDonationsView,
    DonorMembershipsView,
    DonorMeView,
    LogoutView,
    MeView,
    OtpRequestView,
    OtpVerifyView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    PersonViewSet,
    RegisterView,
    TokenLoginView,
)

urlpatterns = [
    path("auth/token/", TokenLoginView.as_view(), name="auth-token"),
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/otp/request/", OtpRequestView.as_view(), name="auth-otp-request"),
    path("auth/otp/verify/", OtpVerifyView.as_view(), name="auth-otp-verify"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
    path("auth/change-password/", ChangePasswordView.as_view(), name="auth-change-password"),
    path("auth/password-reset/request/", PasswordResetRequestView.as_view(), name="auth-password-reset-request"),
    path("auth/password-reset/confirm/", PasswordResetConfirmView.as_view(), name="auth-password-reset-confirm"),
    path("donor/me/", DonorMeView.as_view(), name="donor-me"),
    path("donor/donations/", DonorDonationsView.as_view(), name="donor-donations"),
    path("donor/memberships/", DonorMembershipsView.as_view(), name="donor-memberships"),
    *router_urls({"persons": PersonViewSet}),
]
