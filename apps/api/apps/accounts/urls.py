from apps.core.routing import router_urls

from .views import FundViewSet, LedgerEntryViewSet

urlpatterns = router_urls({"funds": FundViewSet, "ledger": LedgerEntryViewSet})
