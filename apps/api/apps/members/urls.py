from apps.core.routing import router_urls

from .views import (
    CommitteeMembershipViewSet,
    CommitteeTypeViewSet,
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
        "committee-types": CommitteeTypeViewSet,
        "committee-members": CommitteeMembershipViewSet,
        "applications": MembershipApplicationViewSet,
    }
)
