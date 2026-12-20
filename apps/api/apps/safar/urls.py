from apps.core.routing import router_urls

from .views import SafarRegistrationViewSet, SafarTripViewSet

urlpatterns = router_urls(
    {
        "trips": (SafarTripViewSet, "safar-trips"),
        "registrations": (SafarRegistrationViewSet, "safar-registrations"),
    }
)
