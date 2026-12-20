
from apps.core.serializers import AuditedModelSerializer

from .models import Activity


class ActivitySerializer(AuditedModelSerializer):
    class Meta:
        model = Activity
        fields = "__all__"
