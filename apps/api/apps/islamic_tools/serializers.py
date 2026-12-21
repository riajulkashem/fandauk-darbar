from rest_framework import serializers

from apps.core.serializers import AuditedModelSerializer

from .models import Dhikr, District, Dua, NisabRate


class NisabRateViewSetSerializer(AuditedModelSerializer):
    class Meta:
        model = NisabRate
        fields = "__all__"


# Backwards-compatible import name used by views.
NisabRateSerializer = NisabRateViewSetSerializer


class DistrictSerializer(AuditedModelSerializer):
    id = serializers.SlugField(source="code", read_only=True)
    name = serializers.SerializerMethodField()

    class Meta:
        model = District
        fields = ["id", "code", "name", "name_bn", "name_en", "latitude", "longitude", "sort_order", "is_published"]

    def get_name(self, obj):
        return {"bn": obj.name_bn, "en": obj.name_en}


class DhikrSerializer(AuditedModelSerializer):
    id = serializers.SerializerMethodField()
    name = serializers.SerializerMethodField()

    class Meta:
        model = Dhikr
        fields = ["id", "arabic", "name", "name_bn", "name_en", "virtue_bn", "virtue_en", "sort_order", "verify", "is_published"]

    def get_id(self, obj):
        return f"dhikr-{obj.pk}"

    def get_name(self, obj):
        return {"bn": obj.name_bn, "en": obj.name_en}


class DuaSerializer(AuditedModelSerializer):
    title = serializers.SerializerMethodField()
    translation = serializers.SerializerMethodField()

    class Meta:
        model = Dua
        fields = [
            "id", "arabic", "title", "title_bn", "title_en",
            "translation", "translation_bn", "translation_en",
            "source", "reference", "category", "sort_order", "verify", "is_published",
        ]

    def get_title(self, obj):
        return {"bn": obj.title_bn, "en": obj.title_en}

    def get_translation(self, obj):
        return {"bn": obj.translation_bn, "en": obj.translation_en}
