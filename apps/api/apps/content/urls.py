from django.urls import path

from apps.core.routing import router_urls

from .views import (
    AboutView,
    ArticleViewSet,
    ContactInfoView,
    ContactMessageViewSet,
    GalleryAlbumViewSet,
    GalleryMediaFileView,
    HistoryEntryViewSet,
    HistoryView,
    HomeIntroView,
    LeadershipEntryViewSet,
    MediaAssetFileView,
    MediaAssetViewSet,
    NoticeViewSet,
    PageViewSet,
    PublicTotalsView,
    SearchView,
    TagViewSet,
)

urlpatterns = [
    path("about/", AboutView.as_view(), name="about"),
    path("history/", HistoryView.as_view(), name="history"),
    path("contact-info/", ContactInfoView.as_view(), name="contact-info"),
    path("home-intro/", HomeIntroView.as_view(), name="home-intro"),
    path(
        "gallery-media/<int:pk>/file/",
        GalleryMediaFileView.as_view(),
        name="gallery-media-file",
    ),
    path("public-totals/", PublicTotalsView.as_view(), name="public-totals"),
    path("search/", SearchView.as_view(), name="content-search"),
    path(
        "media-assets/<int:pk>/file/",
        MediaAssetFileView.as_view(),
        name="media-asset-file",
    ),
    *router_urls(
        {
            "pages": PageViewSet,
            "articles": ArticleViewSet,
            # Legacy alias (same slugs/payload): kind=notice articles.
            "notices": NoticeViewSet,
            "media-assets": MediaAssetViewSet,
            "leadership": LeadershipEntryViewSet,
            "history-entries": HistoryEntryViewSet,
            "tags": TagViewSet,
            "gallery-albums": GalleryAlbumViewSet,
            "contact-messages": ContactMessageViewSet,
        }
    ),
]
