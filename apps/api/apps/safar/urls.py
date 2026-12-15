from rest_framework.routers import DefaultRouter

from .views import SafarRegistrationViewSet, SafarTripViewSet

router = DefaultRouter()
router.register("trips", SafarTripViewSet, basename="safar-trips")
router.register("registrations", SafarRegistrationViewSet, basename="safar-registrations")

urlpatterns = router.urls
