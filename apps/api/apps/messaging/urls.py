from apps.core.routing import router_urls

from .views import CampaignViewSet, ContactViewSet

urlpatterns = router_urls({"contacts": ContactViewSet, "campaigns": CampaignViewSet})
