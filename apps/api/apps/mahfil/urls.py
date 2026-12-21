from apps.core.routing import router_urls

from .views import BookingRequestViewSet, MahfilSlotViewSet, MahfilViewSet

urlpatterns = router_urls(
    {
        "mahfils": MahfilViewSet,
        "slots": MahfilSlotViewSet,
        "bookings": BookingRequestViewSet,
    }
)
