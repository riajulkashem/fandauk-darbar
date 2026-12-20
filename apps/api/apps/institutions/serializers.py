
from apps.core.serializers import AuditedModelSerializer

from .models import Institution


class InstitutionSerializer(AuditedModelSerializer):
    class Meta:
        model = Institution
        fields = "__all__"
