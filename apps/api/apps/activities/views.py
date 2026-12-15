from rest_framework import viewsets

from apps.users.permissions import ReadOnlyOrEditor

from .models import Activity
from .serializers import ActivitySerializer


class ActivityViewSet(viewsets.ModelViewSet):
    queryset = Activity.objects.all()
    serializer_class = ActivitySerializer
    permission_classes = [ReadOnlyOrEditor]
    filterset_fields = ["category"]
