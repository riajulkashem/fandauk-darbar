from rest_framework.routers import DefaultRouter

from .views import (
    CommitteeMembershipViewSet,
    CommitteeViewSet,
    ComplexProjectViewSet,
    MembershipApplicationViewSet,
    MembershipViewSet,
)

router = DefaultRouter()
router.register("projects", ComplexProjectViewSet, basename="projects")
router.register("memberships", MembershipViewSet, basename="memberships")
router.register("committees", CommitteeViewSet, basename="committees")
router.register("committee-members", CommitteeMembershipViewSet, basename="committee-members")
router.register("applications", MembershipApplicationViewSet, basename="applications")

urlpatterns = router.urls
