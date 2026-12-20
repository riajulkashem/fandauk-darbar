"""Islamic tools config API: public read, super-admin writes.

Settings endpoints return the exact frontend PrayerSettings shape
({methodLabel, hijriOffsetDays, nisab:{...}}) so the web tools and
admin settings screens consume one contract.
"""

from rest_framework import viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.viewsets import ActionPermissionMixin
from apps.users.permissions import IsSuperAdmin

from .models import NisabRate, PrayerSetting
from .serializers import NisabRateSerializer

DISTRICTS = [
    {"id": "brahmanbaria", "name": {"bn": "ব্রাহ্মণবাড়িয়া", "en": "Brahmanbaria"}, "latitude": 23.9608, "longitude": 91.1114},
    {"id": "dhaka", "name": {"bn": "ঢাকা", "en": "Dhaka"}, "latitude": 23.8103, "longitude": 90.4125},
    {"id": "cumilla", "name": {"bn": "কুমিল্লা", "en": "Cumilla"}, "latitude": 23.4607, "longitude": 91.1809},
    {"id": "chattogram", "name": {"bn": "চট্টগ্রাম", "en": "Chattogram"}, "latitude": 22.3569, "longitude": 91.7832},
    {"id": "sylhet", "name": {"bn": "সিলেট", "en": "Sylhet"}, "latitude": 24.8949, "longitude": 91.8687},
    {"id": "rajshahi", "name": {"bn": "রাজশাহী", "en": "Rajshahi"}, "latitude": 24.3745, "longitude": 88.6042},
    {"id": "khulna", "name": {"bn": "খুলনা", "en": "Khulna"}, "latitude": 22.8456, "longitude": 89.5403},
    {"id": "barishal", "name": {"bn": "বরিশাল", "en": "Barishal"}, "latitude": 22.701, "longitude": 90.3532},
    {"id": "rangpur", "name": {"bn": "রংপুর", "en": "Rangpur"}, "latitude": 25.7439, "longitude": 89.2752},
    {"id": "mymensingh", "name": {"bn": "ময়মনসিংহ", "en": "Mymensingh"}, "latitude": 24.7471, "longitude": 90.4203},
]

DHIKRS = [
    {"id": "subhanallah", "arabic": "سُبْحَانَ ٱللَّه", "name": {"bn": "সুবহানাল্লাহ", "en": "SubhanAllah"}, "verify": True},
    {"id": "alhamdulillah", "arabic": "ٱلْحَمْدُ لِلَّه", "name": {"bn": "আলহামদুলিল্লাহ", "en": "Alhamdulillah"}, "verify": True},
    {"id": "allahu-akbar", "arabic": "ٱللَّهُ أَكْبَر", "name": {"bn": "আল্লাহু আকবার", "en": "Allahu Akbar"}, "verify": True},
]


def prayer_payload() -> dict:
    setting = PrayerSetting.objects.first()
    nisab = NisabRate.objects.order_by("-effective_date").first()
    return {
        "methodLabel": {
            "bn": setting.method_label_bn if setting else "করাচি পদ্ধতি (হানাফি আসর)",
            "en": setting.method_label_en if setting else "Karachi method (Hanafi Asr)",
        },
        "hijriOffsetDays": setting.hijri_offset_days if setting else 0,
        "nisab": {
            "goldPerGram": float(nisab.gold_per_gram) if nisab else 14500,
            "silverPerGram": float(nisab.silver_per_gram) if nisab else 170,
            "updatedOnISO": nisab.effective_date.isoformat() if nisab else "2026-12-01",
            "verify": nisab.verify if nisab else True,
        },
    }


class PrayerSettingsView(ActionPermissionMixin, APIView):
    """GET public; PATCH/PUT super admin only (singleton row)."""

    permission_classes_by_action = {
        "GET": [AllowAny],
        "default": [IsSuperAdmin],
    }

    def get(self, request):
        return Response(prayer_payload())

    def _update(self, request):
        setting, _ = PrayerSetting.objects.get_or_create(
            pk=1,
            defaults={
                "method_label_bn": "করাচি পদ্ধতি (হানাফি আসর)",
                "method_label_en": "Karachi method (Hanafi Asr)",
            },
        )
        data = request.data
        if "methodLabel" in data:
            setting.method_label_bn = data["methodLabel"].get("bn", setting.method_label_bn)
            setting.method_label_en = data["methodLabel"].get("en", setting.method_label_en)
        if "hijriOffsetDays" in data:
            setting.hijri_offset_days = data["hijriOffsetDays"]
        setting.save()
        return Response(prayer_payload())

    def patch(self, request):
        return self._update(request)

    def put(self, request):
        return self._update(request)


class NisabRateViewSet(ActionPermissionMixin, viewsets.ModelViewSet):
    queryset = NisabRate.objects.all()
    serializer_class = NisabRateSerializer
    permission_classes_by_action = {
        "GET": [AllowAny],
        "HEAD": [AllowAny],
        "OPTIONS": [AllowAny],
        "default": [IsSuperAdmin],
    }


class StaticListView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    items: list = []

    def get(self, request):
        return Response(self.items)


class DistrictsView(StaticListView):
    items = DISTRICTS


class DhikrsView(StaticListView):
    items = DHIKRS


class DuasView(StaticListView):
    items = []  # empty until scholars approve a source (frontend decision D8)
