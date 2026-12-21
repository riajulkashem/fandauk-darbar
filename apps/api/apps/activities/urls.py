from apps.core.routing import router_urls

from .views import ActivityViewSet

urlpatterns = router_urls({"activities": ActivityViewSet})
