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

from .models import Dhikr, District, Dua, NisabRate, PrayerSetting
from .serializers import DhikrSerializer, DistrictSerializer, DuaSerializer, NisabRateSerializer

DISTRICTS = [
    # Default first: Brahmanbaria (Darbar location: Nasirnagar, Brahmanbaria)
    {"id": "brahmanbaria", "name": {"bn": "ব্রাহ্মণবাড়িয়া", "en": "Brahmanbaria"}, "latitude": 23.9608, "longitude": 91.1114},
    # Dhaka Division
    {"id": "dhaka", "name": {"bn": "ঢাকা", "en": "Dhaka"}, "latitude": 23.8103, "longitude": 90.4125},
    {"id": "faridpur", "name": {"bn": "ফরিদপুর", "en": "Faridpur"}, "latitude": 23.6070, "longitude": 89.8429},
    {"id": "gazipur", "name": {"bn": "গাজীপুর", "en": "Gazipur"}, "latitude": 23.9999, "longitude": 90.4203},
    {"id": "gopalganj", "name": {"bn": "গোপালগঞ্জ", "en": "Gopalganj"}, "latitude": 23.0051, "longitude": 89.8266},
    {"id": "kishoreganj", "name": {"bn": "কিশোরগঞ্জ", "en": "Kishoreganj"}, "latitude": 24.4449, "longitude": 90.7766},
    {"id": "madaripur", "name": {"bn": "মাদারীপুর", "en": "Madaripur"}, "latitude": 23.1641, "longitude": 90.1897},
    {"id": "manikganj", "name": {"bn": "মানিকগঞ্জ", "en": "Manikganj"}, "latitude": 23.8644, "longitude": 90.0047},
    {"id": "munshiganj", "name": {"bn": "মুন্সীগঞ্জ", "en": "Munshiganj"}, "latitude": 23.5422, "longitude": 90.5305},
    {"id": "narayanganj", "name": {"bn": "নারায়ণগঞ্জ", "en": "Narayanganj"}, "latitude": 23.6238, "longitude": 90.5000},
    {"id": "narsingdi", "name": {"bn": "নরসিংদী", "en": "Narsingdi"}, "latitude": 23.9322, "longitude": 90.7151},
    {"id": "rajbari", "name": {"bn": "রাজবাড়ী", "en": "Rajbari"}, "latitude": 23.7574, "longitude": 89.6445},
    {"id": "shariatpur", "name": {"bn": "শরীয়তপুর", "en": "Shariatpur"}, "latitude": 23.2423, "longitude": 90.4348},
    {"id": "tangail", "name": {"bn": "টাঙ্গাইল", "en": "Tangail"}, "latitude": 24.2513, "longitude": 89.9167},
    # Chattogram Division
    {"id": "bandarban", "name": {"bn": "বান্দরবান", "en": "Bandarban"}, "latitude": 22.1953, "longitude": 92.2184},
    {"id": "chandpur", "name": {"bn": "চাঁদপুর", "en": "Chandpur"}, "latitude": 23.2333, "longitude": 90.6712},
    {"id": "chattogram", "name": {"bn": "চট্টগ্রাম", "en": "Chattogram"}, "latitude": 22.3569, "longitude": 91.7832},
    {"id": "coxsbazar", "name": {"bn": "কক্সবাজার", "en": "Cox's Bazar"}, "latitude": 21.4272, "longitude": 92.0058},
    {"id": "cumilla", "name": {"bn": "কুমিল্লা", "en": "Cumilla"}, "latitude": 23.4607, "longitude": 91.1809},
    {"id": "feni", "name": {"bn": "ফেনী", "en": "Feni"}, "latitude": 23.0159, "longitude": 91.3976},
    {"id": "khagrachhari", "name": {"bn": "খাগড়াছড়ি", "en": "Khagrachhari"}, "latitude": 23.1193, "longitude": 91.9847},
    {"id": "lakshmipur", "name": {"bn": "লক্ষ্মীপুর", "en": "Lakshmipur"}, "latitude": 22.9425, "longitude": 90.8412},
    {"id": "noakhali", "name": {"bn": "নোয়াখালী", "en": "Noakhali"}, "latitude": 22.8696, "longitude": 91.0994},
    {"id": "rangamati", "name": {"bn": "রাঙ্গামাটি", "en": "Rangamati"}, "latitude": 22.7324, "longitude": 92.2985},
    # Rajshahi Division
    {"id": "bogura", "name": {"bn": "বগুড়া", "en": "Bogura"}, "latitude": 24.8465, "longitude": 89.3773},
    {"id": "joypurhat", "name": {"bn": "জয়পুরহাট", "en": "Joypurhat"}, "latitude": 25.0968, "longitude": 89.0227},
    {"id": "naogaon", "name": {"bn": "নওগাঁ", "en": "Naogaon"}, "latitude": 24.7936, "longitude": 88.9318},
    {"id": "natore", "name": {"bn": "নাটোর", "en": "Natore"}, "latitude": 24.4206, "longitude": 89.0006},
    {"id": "chapainawabganj", "name": {"bn": "চাঁপাইনবাবগঞ্জ", "en": "Chapainawabganj"}, "latitude": 24.5965, "longitude": 88.2775},
    {"id": "pabna", "name": {"bn": "পাবনা", "en": "Pabna"}, "latitude": 24.0064, "longitude": 89.2372},
    {"id": "rajshahi", "name": {"bn": "রাজশাহী", "en": "Rajshahi"}, "latitude": 24.3745, "longitude": 88.6042},
    {"id": "sirajganj", "name": {"bn": "সিরাজগঞ্জ", "en": "Sirajganj"}, "latitude": 24.4534, "longitude": 89.7007},
    # Khulna Division
    {"id": "bagerhat", "name": {"bn": "বাগেরহাট", "en": "Bagerhat"}, "latitude": 22.6516, "longitude": 89.7859},
    {"id": "chuadanga", "name": {"bn": "চুয়াডাঙ্গা", "en": "Chuadanga"}, "latitude": 23.6402, "longitude": 88.8418},
    {"id": "jashore", "name": {"bn": "যশোর", "en": "Jashore"}, "latitude": 23.1664, "longitude": 89.2081},
    {"id": "jhenaidah", "name": {"bn": "ঝিনাইদহ", "en": "Jhenaidah"}, "latitude": 23.5448, "longitude": 89.1539},
    {"id": "khulna", "name": {"bn": "খুলনা", "en": "Khulna"}, "latitude": 22.8456, "longitude": 89.5403},
    {"id": "kushtia", "name": {"bn": "কুষ্টিয়া", "en": "Kushtia"}, "latitude": 23.9013, "longitude": 89.1205},
    {"id": "magura", "name": {"bn": "মাগুরা", "en": "Magura"}, "latitude": 23.4873, "longitude": 89.4199},
    {"id": "meherpur", "name": {"bn": "মেহেরপুর", "en": "Meherpur"}, "latitude": 23.7622, "longitude": 88.6318},
    {"id": "narail", "name": {"bn": "নড়াইল", "en": "Narail"}, "latitude": 23.1725, "longitude": 89.5127},
    {"id": "satkhira", "name": {"bn": "সাতক্ষীরা", "en": "Satkhira"}, "latitude": 22.7185, "longitude": 89.0705},
    # Barishal Division
    {"id": "barguna", "name": {"bn": "বরগুনা", "en": "Barguna"}, "latitude": 22.1592, "longitude": 90.1264},
    {"id": "barishal", "name": {"bn": "বরিশাল", "en": "Barishal"}, "latitude": 22.7010, "longitude": 90.3532},
    {"id": "bhola", "name": {"bn": "ভোলা", "en": "Bhola"}, "latitude": 22.6859, "longitude": 90.6482},
    {"id": "jhalokati", "name": {"bn": "ঝালকাঠি", "en": "Jhalokati"}, "latitude": 22.6406, "longitude": 90.1987},
    {"id": "patuakhali", "name": {"bn": "পটুয়াখালী", "en": "Patuakhali"}, "latitude": 22.3596, "longitude": 90.3299},
    {"id": "pirojpur", "name": {"bn": "পিরোজপুর", "en": "Pirojpur"}, "latitude": 22.5841, "longitude": 89.9720},
    # Sylhet Division
    {"id": "habiganj", "name": {"bn": "হবিগঞ্জ", "en": "Habiganj"}, "latitude": 24.3749, "longitude": 91.4155},
    {"id": "moulvibazar", "name": {"bn": "মৌলভীবাজার", "en": "Moulvibazar"}, "latitude": 24.4829, "longitude": 91.7774},
    {"id": "sunamganj", "name": {"bn": "সুনামগঞ্জ", "en": "Sunamganj"}, "latitude": 25.0658, "longitude": 91.3950},
    {"id": "sylhet", "name": {"bn": "সিলেট", "en": "Sylhet"}, "latitude": 24.8949, "longitude": 91.8687},
    # Rangpur Division
    {"id": "dinajpur", "name": {"bn": "দিনাজপুর", "en": "Dinajpur"}, "latitude": 25.6217, "longitude": 88.6355},
    {"id": "gaibandha", "name": {"bn": "গাইবান্ধা", "en": "Gaibandha"}, "latitude": 25.3288, "longitude": 89.5281},
    {"id": "kurigram", "name": {"bn": "কুড়িগ্রাম", "en": "Kurigram"}, "latitude": 25.8054, "longitude": 89.6362},
    {"id": "lalmonirhat", "name": {"bn": "লালমনিরহাট", "en": "Lalmonirhat"}, "latitude": 25.9923, "longitude": 89.2847},
    {"id": "nilphamari", "name": {"bn": "নীলফামারী", "en": "Nilphamari"}, "latitude": 25.9318, "longitude": 88.8560},
    {"id": "panchagarh", "name": {"bn": "পঞ্চগড়", "en": "Panchagarh"}, "latitude": 26.3411, "longitude": 88.5542},
    {"id": "rangpur", "name": {"bn": "রংপুর", "en": "Rangpur"}, "latitude": 25.7439, "longitude": 89.2752},
    {"id": "thakurgaon", "name": {"bn": "ঠাকুরগাঁও", "en": "Thakurgaon"}, "latitude": 26.0337, "longitude": 88.4617},
    # Mymensingh Division
    {"id": "jamalpur", "name": {"bn": "জামালপুর", "en": "Jamalpur"}, "latitude": 24.9375, "longitude": 89.9378},
    {"id": "mymensingh", "name": {"bn": "ময়মনসিংহ", "en": "Mymensingh"}, "latitude": 24.7471, "longitude": 90.4203},
    {"id": "netrokona", "name": {"bn": "নেত্রকোণা", "en": "Netrokona"}, "latitude": 24.8808, "longitude": 90.7279},
    {"id": "sherpur", "name": {"bn": "শেরপুর", "en": "Sherpur"}, "latitude": 25.0205, "longitude": 90.0153},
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
        "methodCode": setting.method_code if setting else PrayerSetting.MethodCode.KARACHI,
        "madhab": setting.madhab if setting else PrayerSetting.Madhab.HANAFI,
        "hijriOffsetDays": setting.hijri_offset_days if setting else 0,
        # No NisabRate row -> null rates, never invented figures/dates.
        "nisab": {
            "goldPerGram": float(nisab.gold_per_gram) if nisab else None,
            "silverPerGram": float(nisab.silver_per_gram) if nisab else None,
            "updatedOnISO": nisab.effective_date.isoformat() if nisab else None,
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
        if "methodCode" in data:
            code = str(data["methodCode"])
            if code not in PrayerSetting.MethodCode.values:
                return Response({"detail": "Invalid methodCode."}, status=400)
            setting.method_code = code
        if "madhab" in data:
            madhab = str(data["madhab"])
            if madhab not in PrayerSetting.Madhab.values:
                return Response({"detail": "Invalid madhab."}, status=400)
            setting.madhab = madhab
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

    def get(self, request):
        rows = District.objects.filter(is_published=True)
        if not rows.exists():
            return Response(self.items)
        return Response(DistrictSerializer(rows, many=True).data)


class DhikrsView(StaticListView):
    # DB-only (like Duas): unpublishing every dhikr must not resurrect
    # code constants. The frontend tasbih tool may fall back to its own
    # generic phrases in mock mode.
    items = []

    def get(self, request):
        rows = Dhikr.objects.filter(is_published=True)
        return Response(DhikrSerializer(rows, many=True).data)


class DuasView(StaticListView):
    items = []  # DB-backed; empty until scholars publish approved duas

    def get(self, request):
        rows = Dua.objects.filter(is_published=True)
        return Response(DuaSerializer(rows, many=True).data)


class _IslamicContentViewSet(ActionPermissionMixin, viewsets.ModelViewSet):
    permission_classes_by_action = {
        "GET": [AllowAny],
        "HEAD": [AllowAny],
        "OPTIONS": [AllowAny],
        "default": [IsSuperAdmin],
    }

    def get_queryset(self):
        qs = super().get_queryset()
        from apps.users.permissions import get_role

        if get_role(getattr(self.request, "user", None)) == "super_admin":
            return qs
        return qs.filter(is_published=True)


class DistrictViewSet(_IslamicContentViewSet):
    queryset = District.objects.all()
    serializer_class = DistrictSerializer
    lookup_field = "code"
    search_fields = ["name_bn", "name_en", "code"]


class DhikrViewSet(_IslamicContentViewSet):
    queryset = Dhikr.objects.all()
    serializer_class = DhikrSerializer


class DuaViewSet(_IslamicContentViewSet):
    queryset = Dua.objects.all()
    serializer_class = DuaSerializer
    filterset_fields = ["category", "is_published"]
    search_fields = ["title_bn", "title_en", "arabic"]
