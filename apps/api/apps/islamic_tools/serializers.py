from rest_framework import serializers

from .models import NisabRate, PrayerSetting


class PrayerSettingSerializer(serializers.ModelSerializer):
    class Meta:
        model = PrayerSetting
        fields = "__all__"


class NisabRateSerializer(serializers.ModelSerializer):
    class Meta:
        model = NisabRate
        fields = "__all__"
