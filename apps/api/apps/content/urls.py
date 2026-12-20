from django.urls import path

from apps.core.routing import router_urls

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

urlpatterns = [
    path("about/", AboutView.as_view(), name="about"),
    path("history/", HistoryView.as_view(), name="history"),
    path("contact-info/", ContactInfoView.as_view(), name="contact-info"),
    path("home-intro/", HomeIntroView.as_view(), name="home-intro"),
    *router_urls(
        {
            "pages": PageViewSet,
            "notices": NoticeViewSet,
            "gallery-albums": GalleryAlbumViewSet,
            "contact-messages": ContactMessageViewSet,
        }
    ),
]
