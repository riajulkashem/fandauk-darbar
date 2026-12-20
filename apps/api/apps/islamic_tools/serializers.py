
from apps.core.serializers import AuditedModelSerializer

from .models import NisabRate


class NisabRateSerializer(AuditedModelSerializer):
    class Meta:
        model = NisabRate
        fields = "__all__"
