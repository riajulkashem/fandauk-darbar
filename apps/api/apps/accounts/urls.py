from apps.core.routing import router_urls

from .views import FundViewSet, LedgerEntryViewSet, PeriodCloseViewSet

urlpatterns = router_urls(
    {"funds": FundViewSet, "ledger": LedgerEntryViewSet, "periods": PeriodCloseViewSet}
)
