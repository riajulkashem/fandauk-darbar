from django.urls import path

from apps.core.routing import router_urls

from .views import (
    AboutView,
    ArticleViewSet,
    ContactInfoView,
    ContactMessageViewSet,
    ContactSectionView,
    DonateSectionView,
    GalleryAlbumViewSet,
    GalleryMediaFileView,
    GalleryMediaView,
    HeroView,
    HistoryEntryViewSet,
    HistorySectionView,
    HistoryView,
    HomeIntroView,
    LeadershipEntryViewSet,
    LineageView,
    MahfilSectionView,
    MediaAssetFileView,
    MediaAssetViewSet,
    MembershipSectionView,
    NoticeViewSet,
    PageViewSet,
    PublicTotalsView,
    SearchView,
    SectionHeadingsView,
    TagViewSet,
)

urlpatterns = [
    path("about/", AboutView.as_view(), name="about"),
    path("history/", HistoryView.as_view(), name="history"),
    path("contact-info/", ContactInfoView.as_view(), name="contact-info"),
    path("home-intro/", HomeIntroView.as_view(), name="home-intro"),
    path("hero/", HeroView.as_view(), name="hero"),
    path("lineage/", LineageView.as_view(), name="lineage"),
    path("history-section/", HistorySectionView.as_view(), name="history-section"),
    path("mahfil-section/", MahfilSectionView.as_view(), name="mahfil-section"),
    path("donate-section/", DonateSectionView.as_view(), name="donate-section"),
    path("section-headings/", SectionHeadingsView.as_view(), name="section-headings"),
    path("membership-section/", MembershipSectionView.as_view(), name="membership-section"),
    path("contact-section/", ContactSectionView.as_view(), name="contact-section"),
    path("gallery-media/", GalleryMediaView.as_view(), name="gallery-media"),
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
