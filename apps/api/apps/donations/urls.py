from django.urls import path

from apps.core.routing import router_urls

from .views import (
    BankDetailsView,
    CampaignsView,
    DonationViewSet,
    PurposesView,
    ShurjoPayCallbackView,
    ShurjoPayIpnView,
)

urlpatterns = [
    path("purposes/", PurposesView.as_view(), name="donation-purposes"),
    path("bank-details/", BankDetailsView.as_view(), name="bank-details"),
    path("campaigns/", CampaignsView.as_view(), name="donation-campaigns"),
    path("callback/", ShurjoPayCallbackView.as_view(), name="shurjopay-callback"),
    path("ipn/", ShurjoPayIpnView.as_view(), name="shurjopay-ipn"),
    *router_urls({"donations": DonationViewSet}),
]
