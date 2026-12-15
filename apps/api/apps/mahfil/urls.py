from rest_framework.routers import DefaultRouter

from .views import BookingRequestViewSet, MahfilSlotViewSet, MahfilViewSet

router = DefaultRouter()
router.register("mahfils", MahfilViewSet, basename="mahfils")
router.register("slots", MahfilSlotViewSet, basename="slots")
router.register("bookings", BookingRequestViewSet, basename="bookings")

urlpatterns = router.urls
