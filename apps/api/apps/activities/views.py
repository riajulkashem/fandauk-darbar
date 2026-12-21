from rest_framework import viewsets

from apps.users.models import Role
from apps.users.permissions import ReadOnlyOrEditor, get_role

from .models import Activity
from .serializers import ActivitySerializer


class ActivityViewSet(viewsets.ModelViewSet):
    queryset = Activity.objects.select_related("cover_image").all()
    serializer_class = ActivitySerializer
    permission_classes = [ReadOnlyOrEditor]
    filterset_fields = ["category", "status"]
    search_fields = ["title_bn", "title_en", "description_bn", "description_en"]

    def get_queryset(self):
        qs = super().get_queryset()
        role = get_role(getattr(self.request, "user", None))
        if role not in (Role.SUPER_ADMIN, Role.CONTENT_EDITOR):
            qs = qs.filter(status="published")
        return qs
