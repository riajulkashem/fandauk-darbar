from rest_framework.routers import DefaultRouter

from .views import CampaignViewSet, ContactViewSet

router = DefaultRouter()
router.register("contacts", ContactViewSet, basename="contacts")
router.register("campaigns", CampaignViewSet, basename="campaigns")

urlpatterns = router.urls
