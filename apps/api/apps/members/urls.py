from apps.core.routing import router_urls

from .views import (
    CommitteeMembershipViewSet,
    CommitteeViewSet,
    ComplexProjectViewSet,
    MembershipApplicationViewSet,
    MembershipViewSet,
)

urlpatterns = router_urls(
    {
        "projects": ComplexProjectViewSet,
        "memberships": MembershipViewSet,
        "committees": CommitteeViewSet,
        "committee-members": CommitteeMembershipViewSet,
        "applications": MembershipApplicationViewSet,
    }
)
