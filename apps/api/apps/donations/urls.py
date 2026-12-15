from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    BankDetailsView,
    DonationViewSet,
    PurposesView,
    ShurjoPayCallbackView,
    ShurjoPayIpnView,
)

router = DefaultRouter()
router.register("donations", DonationViewSet, basename="donations")

urlpatterns = [
    path("purposes/", PurposesView.as_view(), name="donation-purposes"),
    path("bank-details/", BankDetailsView.as_view(), name="bank-details"),
    path("callback/", ShurjoPayCallbackView.as_view(), name="shurjopay-callback"),
    path("ipn/", ShurjoPayIpnView.as_view(), name="shurjopay-ipn"),
    *router.urls,
]
