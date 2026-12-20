from apps.core.routing import router_urls

from .views import InstitutionViewSet

urlpatterns = router_urls({"institutions": InstitutionViewSet})
