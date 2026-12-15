from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    AboutView,
    ContactInfoView,
    ContactMessageViewSet,
    GalleryAlbumViewSet,
    HistoryView,
    HomeIntroView,
    NoticeViewSet,
    PageViewSet,
)

router = DefaultRouter()
router.register("pages", PageViewSet, basename="pages")
router.register("notices", NoticeViewSet, basename="notices")
router.register("gallery-albums", GalleryAlbumViewSet, basename="gallery-albums")
router.register("contact-messages", ContactMessageViewSet, basename="contact-messages")

urlpatterns = [
    path("about/", AboutView.as_view(), name="about"),
    path("history/", HistoryView.as_view(), name="history"),
    path("contact-info/", ContactInfoView.as_view(), name="contact-info"),
    path("home-intro/", HomeIntroView.as_view(), name="home-intro"),
    *router.urls,
]
