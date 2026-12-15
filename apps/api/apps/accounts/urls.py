from rest_framework.routers import DefaultRouter

from .views import FundViewSet, LedgerEntryViewSet

router = DefaultRouter()
router.register("funds", FundViewSet, basename="funds")
router.register("ledger", LedgerEntryViewSet, basename="ledger")

urlpatterns = router.urls
