from rest_framework import serializers

from apps.content.serializers import media_file_url
from apps.core.serializers import AuditedModelSerializer

from .models import Activity


class ActivitySerializer(AuditedModelSerializer):
    cover_url = serializers.SerializerMethodField()

    class Meta:
        model = Activity
        fields = "__all__"

    def get_cover_url(self, obj):
        return media_file_url(obj.cover_image, self, "media-asset-file")
