"""Seed the fictional demo dataset (dev only — never production data).

Mirrors the frontend sample data (apps/web/src/features/*/mock.ts):
people tagged (নমুনা), 017000000xx mobiles, @demo.fandauk.local staff
accounts. Idempotent: re-running updates rows by natural keys.

Demo logins (local development only):
  super@demo.fandauk.local      / super12345
  accountant@demo.fandauk.local / accountant12345
  editor@demo.fandauk.local     / editor12345
  donor@demo.fandauk.local      / donor12345
"""

from datetime import date
from decimal import Decimal

from django.conf import settings
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from apps.accounts.models import Fund, LedgerEntry
from apps.activities.models import Activity
from apps.content.models import (
    ContactMessage,
    GalleryAlbum,
    GalleryMedia,
    Notice,
    Page,
)
from apps.core.models import AuditLog, SiteSetting
from apps.donations.models import Donation, PaymentTransaction, Receipt
from apps.institutions.models import Institution
from apps.islamic_tools.models import NisabRate, PrayerSetting
from apps.mahfil.models import BookingRequest, Mahfil, MahfilSlot
from apps.members.models import (
    Committee,
    CommitteeMembership,
    ComplexProject,
    Membership,
    MembershipApplication,
)
from apps.messaging.models import Campaign, Contact, MessageDelivery
from apps.safar.models import SafarExpense, SafarParticipant, SafarRegistration, SafarTrip
from apps.users.models import Person, Profile, Role

D = Decimal

# Demo dates are anchored to the 2026-12-24 design snapshot; shift them
# by the same offset on every seed run so the demo calendar stays
# "current" (upcoming mahfils stay upcoming, reports stay recent).
_SEED_ANCHOR = date(2026, 12, 24)


def rel(value):
    if isinstance(value, str):
        value = date.fromisoformat(value)
    if isinstance(value, date):
        return value + (date.today() - _SEED_ANCHOR)
    return value


def bn_en(bn, en):
    return {"bn": bn, "en": en}


PERSONS = [
    # code, name_bn, name_en, mobile, village_bn, village_en, kinds, projects, since_year
    ("demo-donor", "মোঃ নমুনা উত্তম", "Md. Nomuna Uttam", "01700000001",
     "ফান্দাউক — কেন্দ্রীয় পাড়া", "Fandauk — central para",
     ["lifetime", "donor", "complex"], ["complex-building"], 2024),
    ("p-rafikul", "মোঃ রফিকুল ইসলাম (নমুনা)", "Md. Rafikul Islam (Demo)", "01700000002",
     "ফান্দাউক — উত্তর পাড়া", "Fandauk — north para", ["lifetime", "donor"], [], 2023),
    ("p-selim", "হাজী মোঃ সেলিম উদ্দিন (নমুনা)", "Hazi Md. Selim Uddin (Demo)", "01700000003",
     "ফান্দাউক — দক্ষিণ পাড়া", "Fandauk — south para",
     ["donor", "complex"], ["madrasa-development", "library-project"], 2024),
    ("p-abdullah", "মোঃ আব্দুল্লাহ আল মামুন (নমুনা)", "Md. Abdullah Al Mamun (Demo)", "01700000004",
     "ফান্দাউক — কেন্দ্রীয় পাড়া", "Fandauk — central para", ["donor"], [], 2025),
    ("p-nurul", "মোঃ নুরুল হক (নমুনা)", "Md. Nurul Hoque (Demo)", "01700000005",
     "ফান্দাউক — উত্তর পাড়া", "Fandauk — north para", ["lifetime", "donor"], [], 2022),
    ("p-yasin", "মাওলানা মোঃ ইয়াসিন (নমুনা)", "Maulana Md. Yasin (Demo)", "01700000006",
     "ফান্দাউক — কেন্দ্রীয় পাড়া", "Fandauk — central para", ["donor"], [], 2024),
    ("p-tanvir", "মোঃ তানভীর হাসান (নমুনা)", "Md. Tanvir Hasan (Demo)", "01700000007",
     "ফান্দাউক — দক্ষিণ পাড়া", "Fandauk — south para",
     ["donor", "complex"], ["complex-building"], 2025),
    ("p-shahjahan", "মোঃ শাহজাহান মিয়া (নমুনা)", "Md. Shahjahan Mia (Demo)", "01700000008",
     "ফান্দাউক — উত্তর পাড়া", "Fandauk — north para", ["donor"], [], 2023),
    ("p-imran", "মোঃ ইমরান হোসেন (নমুনা)", "Md. Imran Hossain (Demo)", "01700000009",
     "ফান্দাউক — কেন্দ্রীয় পাড়া", "Fandauk — central para",
     ["complex"], ["orphan-fund-project", "complex-building"], 2025),
    ("p-ayesha", "মোসাঃ আয়েশা বেগম (নমুনা)", "Mosammat Ayesha Begum (Demo)", "01700000010",
     "ফান্দাউক — দক্ষিণ পাড়া", "Fandauk — south para", ["donor"], [], 2024),
    ("p-kamal", "মোঃ কামাল উদ্দিন (নমুনা)", "Md. Kamal Uddin (Demo)", "01700000011",
     "ফান্দাউক — উত্তর পাড়া", "Fandauk — north para", ["donor"], [], 2025),
]

STAFF = [
    # email, password, role, person_code, name
    ("super@demo.fandauk.local", "super12345", Role.SUPER_ADMIN, None,
     ("মোঃ আরিফুল ইসলাম (নমুনা)", "Md. Ariful Islam (Demo)")),
    ("accountant@demo.fandauk.local", "accountant12345", Role.ACCOUNTANT, None,
     ("মোঃ মিজানুর রহমান (নমুনা)", "Md. Mizanur Rahman (Demo)")),
    ("editor@demo.fandauk.local", "editor12345", Role.CONTENT_EDITOR, "p-tanvir",
     ("মোঃ তানভীর হাসান (নমুনা)", "Md. Tanvir Hasan (Demo)")),
    ("donor@demo.fandauk.local", "donor12345", Role.DONOR_MEMBER, "demo-donor",
     ("মোঃ নমুনা উত্তম", "Md. Nomuna Uttam")),
]

FUNDS = [
    ("orphanage", "এতিমখানা", "Orphanage", 1),
    ("hafizi", "হাফিজিয়া মাদ্রাসা", "Hafizi Madrasa", 2),
    ("alia", "আলিয়া মাদ্রাসা", "Alia Madrasa", 3),
    ("complex", "কমপ্লেক্স প্রকল্প", "Complex project", 4),
    ("mahfil", "মাহফিল", "Mahfil", 5),
    ("general", "সাধারণ তহবিল", "General fund", 6),
    ("safar", "সফর", "Safar", 7),
]

# id, date, fund, kind, category(bn,en), description(bn,en), amount, source_type, source_ref
LEDGER = [
    ("led-01", "2026-12-12", "hafizi", "income", ("হাফিজিয়া মাদ্রাসা দান", "Hafizi Madrasa donation"),
     ("যাচাইকৃত অনলাইন দান — রফিকুল ইসলাম (নমুনা)", "Verified online donation — Rafikul Islam (Demo)"), 6000, "donation", "RCP-2026-914"),
    ("led-02", "2026-12-10", "orphanage", "income", ("এতিমখানা দান", "Orphanage donation"),
     ("যাচাইকৃত অনলাইন দান — মোঃ নমুনা উত্তম", "Verified online donation — Md. Nomuna Uttam"), 5000, "donation", "RCP-2026-901"),
    ("led-03", "2026-12-08", "hafizi", "income", ("প্রতিষ্ঠান আয়", "Institution income"),
     ("মাসিক কালেকশন — হাফিজী মাদ্রাসা", "Monthly collection — Hafizi Madrasa"), 12000, "institution", "hafizi-madrasa"),
    ("led-04", "2026-12-05", "general", "income", ("দাতা সদস্যের মাসিক দান", "Donor-member monthly gift"),
     ("সেলিম উদ্দিন (নমুনা) — মাসিক দান", "Selim Uddin (Demo) — monthly gift"), 3000, "donation", "RCP-2026-886"),
    ("led-05", "2026-12-03", "orphanage", "expense", ("এতিমদের খাবার", "Orphan meals"),
     ("ডিসেম্বর প্রথম পাক্ষিকের বাজার", "First fortnight of December provisions"), 8500, "manual", "VCH-2026-121"),
    ("led-06", "2026-11-28", "mahfil", "income", ("মাহফিল দান", "Mahfil donation"),
     ("যাচাইকৃত অনলাইন দান — মাহফিল তহবিল", "Verified online donation — mahfil fund"), 2000, "donation", "RCP-2026-742"),
    ("led-07", "2026-11-25", "mahfil", "expense", ("মঞ্চ ও প্যান্ডেল", "Stage & pandal"),
     ("নভেম্বর মাসিক মাহফিলের মঞ্চসজ্জা", "November monthly mahfil stage decoration"), 6400, "manual", "VCH-2026-118"),
    ("led-08", "2026-11-20", "alia", "income", ("প্রতিষ্ঠান আয়", "Institution income"),
     ("মাসিক কালেকশন — আলিয়া মাদ্রাসা", "Monthly collection — Alia Madrasa"), 15000, "institution", "alia-madrasa"),
    ("led-09", "2026-11-18", "alia", "expense", ("শিক্ষক সম্মানী", "Teacher honorarium"),
     ("আলিয়া মাদ্রাসা — নভেম্বর সম্মানী", "Alia Madrasa — November honorarium"), 9000, "institution", "alia-madrasa"),
    ("led-10", "2026-11-15", "complex", "income", ("কমপ্লেক্স প্রকল্প দান", "Complex project donation"),
     ("যাচাইকৃত অনলাইন দান — কমপ্লেক্স প্রকল্প", "Verified online donation — complex project"), 25000, "donation", "RCP-2026-693"),
    ("led-11", "2026-11-10", "complex", "expense", ("নির্মাণ সামগ্রী", "Construction materials"),
     ("কমপ্লেক্স ভবন — ইট ও সিমেন্ট", "Complex building — bricks & cement"), 18000, "manual", "VCH-2026-112"),
    ("led-12", "2026-11-08", "safar", "income", ("সফর অংশগ্রহণ ফি", "Safar participation fee"),
     ("মুছাপুর সফর ২০২৫ — অংশগ্রহণকারীদের পেমেন্ট", "Mushapur safar 2025 — participant payments"), 13500, "safar", "mushapur-2025"),
    ("led-13", "2026-11-06", "safar", "expense", ("যাতায়াত", "Transport"),
     ("মুছাপুর সফর — বাস ভাড়া", "Mushapur safar — bus hire"), 7000, "safar", "mushapur-2025"),
    ("led-14", "2026-10-30", "general", "income", ("সাধারণ দান", "General donation"),
     ("যাচাইকৃত অনলাইন দান — সাধারণ তহবিল", "Verified online donation — general fund"), 5000, "donation", "RCP-2026-519"),
    ("led-15", "2026-10-26", "hafizi", "expense", ("শিক্ষক সম্মানী", "Teacher honorarium"),
     ("হাফিজী মাদ্রাসা — অক্টোবর সম্মানী", "Hafizi Madrasa — October honorarium"), 11000, "institution", "hafizi-madrasa"),
    ("led-16", "2026-10-20", "orphanage", "income", ("এতিমখানা দান", "Orphanage donation"),
     ("যাচাইকৃত অনলাইন দান — এতিমখানা", "Verified online donation — orphanage"), 7500, "donation", "RCP-2026-611"),
    ("led-17", "2026-10-12", "general", "expense", ("শীতকালীন সহায়তা", "Winter assistance"),
     ("কম্বল বিতরণের প্রাথমিক খরচ", "Initial winter blanket distribution cost"), 4200, "manual", "VCH-2026-104"),
    ("led-18", "2026-12-11", "general", "expense", ("অফিস ও ছাপাখানা", "Office & printing"),
     ("রসিদ ছাপা ও অফিস সামগ্রী", "Receipt printing & office supplies"), 2500, "manual", "VCH-2026-124"),
]

# person_code, purpose, amount, channel_bn, channel_en, txn_ref, status, receipt_no, date, anonymous
DONATIONS = [
    ("p-rafikul", "hafizi", 6000, "shurjoPay", "shurjoPay", "SP-88190", "verified", "RCP-2026-914", "2026-12-12", False),
    ("demo-donor", "orphanage", 5000, "Bank transfer", "Bank transfer", "IBB-4471", "verified", "RCP-2026-901", "2026-12-10", False),
    ("p-selim", "complex", 10000, "shurjoPay", "shurjoPay", "SP-88213", "pending", None, "2026-12-12", False),
    (None, "general", 2000, "shurjoPay", "shurjoPay", "NGD-90334", "pending", None, "2026-12-11", True),
    ("p-ayesha", "mahfil", 1500, "shurjoPay", "shurjoPay", "RKT-77120", "pending", None, "2026-12-11", False),
    ("p-abdullah", "alia", 3000, "Card (shurjoPay)", "Card (shurjoPay)", "SP-87901", "verified", "RCP-2026-877", "2026-12-06", False),
    ("p-nurul", "orphanage", 10000, "Bank transfer", "Bank transfer", "IBB-4390", "verified", "RCP-2026-860", "2026-12-02", False),
    ("p-tanvir", "general", 500, "shurjoPay", "shurjoPay", "SP-87877", "failed", None, "2026-12-01", False),
    ("p-kamal", "hafizi", 4000, "ব্যাংক ট্রান্সফার", "Bank transfer", "BNK-SLIP-12", "pending", None, "2026-12-09", False),
]

PROJECTS = [
    ("complex-building", "কমপ্লেক্স ভবন প্রকল্প", "Complex building project", True),
    ("madrasa-development", "মাদ্রাসা উন্নয়ন প্রকল্প", "Madrasa development project", True),
    ("library-project", "পাঠাগার প্রকল্প", "Library project", True),
    ("orphan-fund-project", "এতিম তহবিল প্রকল্প", "Orphan fund project", True),
]

COMMITTEES = [
    ("com-complex", "কমপ্লেক্স পরিচালনা কমিটি", "Complex Management Committee", "মেয়াদ ২০২৬–২০২৭", "Term 2026–2027",
     [("p-nurul", "সভাপতি", "President"), ("p-selim", "সম্পাদক", "Secretary"), ("demo-donor", "সদস্য", "Member")]),
    ("com-mahfil", "মাহফিল কমিটি", "Mahfil Committee", "মেয়াদ ২০২৬–২০২৭", "Term 2026–2027",
     [("p-rafikul", "সভাপতি", "President"), ("p-abdullah", "সম্পাদক", "Secretary"), ("p-tanvir", "সদস্য", "Member")]),
    ("com-village-central", "গ্রাম কমিটি — কেন্দ্রীয় পাড়া", "Village Committee — central para", "মেয়াদ ২০২৬", "Term 2026",
     [("p-shahjahan", "সভাপতি", "President"), ("p-yasin", "সম্পাদক", "Secretary"), ("p-ayesha", "সদস্য", "Member")]),
]

# code, slot_code, type, district_code, district(bn,en), date, time, title(bn,en), venue(bn,en), status, verify
MAHFILS = [
    ("m-monthly-dec", "slot-dec-monthly", "monthly", "brahmanbaria", ("ব্রাহ্মণবাড়িয়া", "Brahmanbaria"), "2026-12-19", "3:00 PM",
     ("মাসিক মাহফিল ও জিকির মজলিস", "Monthly Mahfil & Zikir Majlis"), ("দরবার শরীফ প্রাঙ্গণ", "Darbar Sharif premises"), "open", False),
    ("m-weekly-milad", "slot-dec-weekly", "weekly", "brahmanbaria", ("ব্রাহ্মণবাড়িয়া", "Brahmanbaria"), "2026-12-17", "8:00 PM",
     ("সাপ্তাহিক মিলাদ মাহফিল (বৃহস্পতিবার)", "Weekly Milad Mahfil (Thursday)"), ("দরবার শরীফ", "Darbar Sharif"), "requested", True),
    ("m-weekly-2", "slot-dec-weekly-2", "weekly", "cumilla", ("কুমিল্লা", "Cumilla"), "2026-12-24", "8:00 PM",
     ("সাপ্তাহিক মিলাদ মাহফিল (বৃহস্পতিবার)", "Weekly Milad Mahfil (Thursday)"), ("ফান্দাউক দরবার শরীফ", "Fandauk Darbar Sharif"), "open", True),
    ("m-annual-isale-sawab", "slot-isale-sawab", "annual", "brahmanbaria", ("ব্রাহ্মণবাড়িয়া", "Brahmanbaria"), "2027-02-26", "বাদ আসর",
     ("বার্ষিক ইসালে সাওয়াব মাহফিল (ফাল্গুনের শেষ শুক্রবার)", "Annual Isale Sawab Mahfil (last Friday of Falgun)"), ("দরবার শরীফ প্রাঙ্গণ", "Darbar Sharif premises"), "booked", True),
    ("m-monthly-jan", None, "monthly", "brahmanbaria", ("ব্রাহ্মণবাড়িয়া", "Brahmanbaria"), "2027-01-16", "3:00 PM",
     ("মাসিক মাহফিল ও জিকির মজলিস", "Monthly Mahfil & Zikir Majlis"), ("দরবার শরীফ প্রাঙ্গণ", "Darbar Sharif premises"), "booked", False),
    ("m-special-dec", "slot-dec-special", "other", "dhaka", ("ঢাকা", "Dhaka"), "2026-12-28", "6:00 PM",
     ("বিশেষ মিলাদ ও দোয়া মাহফিল", "Special Milad & Dua Mahfil"), ("ফান্দাউক দরবার শরীফ", "Fandauk Darbar Sharif"), "requested", False),
    ("m-past-nov", None, "monthly", "brahmanbaria", ("ব্রাহ্মণবাড়িয়া", "Brahmanbaria"), "2026-11-20", "3:00 PM",
     ("মাসিক মাহফিল ও জিকির মজলিস", "Monthly Mahfil & Zikir Majlis"), ("দরবার শরীফ প্রাঙ্গণ", "Darbar Sharif premises"), "completed", False),
    ("m-past-oct", None, "monthly", "brahmanbaria", ("ব্রাহ্মণবাড়িয়া", "Brahmanbaria"), "2026-10-17", "3:00 PM",
     ("মাসিক মাহফিল ও জিকির মজলিস", "Monthly Mahfil & Zikir Majlis"), ("দরবার শরীফ প্রাঙ্গণ", "Darbar Sharif premises"), "completed", False),
    ("m-past-aug", None, "monthly", "sylhet", ("সিলেট", "Sylhet"), "2026-08-21", "4:00 PM",
     ("মাসিক মাহফিল (সিলেট)", "Monthly Mahfil (Sylhet)"), ("ফান্দাউক দরবার শরীফ", "Fandauk Darbar Sharif"), "completed", False),
    ("m-weekly-jan", "slot-jan-weekly", "weekly", "cumilla", ("কুমিল্লা", "Cumilla"), "2027-01-08", "8:00 PM",
     ("সাপ্তাহিক মিলাদ মাহফিল (বৃহস্পতিবার)", "Weekly Milad Mahfil (Thursday)"), ("ফান্দাউক দরবার শরীফ", "Fandauk Darbar Sharif"), "open", True),
    ("m-monthly-feb", None, "monthly", "brahmanbaria", ("ব্রাহ্মণবাড়িয়া", "Brahmanbaria"), "2027-02-20", "3:00 PM",
     ("মাসিক মাহফিল ও জিকির মজলিস", "Monthly Mahfil & Zikir Majlis"), ("দরবার শরীফ প্রাঙ্গণ", "Darbar Sharif premises"), "booked", False),
    ("m-annual-mar", "slot-annual-2027", "annual", "dhaka", ("ঢাকা", "Dhaka"), "2027-03-05", "9:00 AM",
     ("বার্ষিক ওয়াজ মাহফিল", "Annual Waz Mahfil"), ("ফান্দাউক দরবার শরীফ", "Fandauk Darbar Sharif"), "open", False),
    ("m-other-jan", "slot-jan-special", "other", "brahmanbaria", ("ব্রাহ্মণবাড়িয়া", "Brahmanbaria"), "2027-01-25", "6:00 PM",
     ("বিশেষ দোয়া মাহফিল", "Special Dua Mahfil"), ("দরবার শরীফ", "Darbar Sharif"), "requested", False),
]

BOOKINGS = [
    ("bk-demo-1", "m-monthly-dec", "মোঃ সাকিব হাসান (নমুনা)", "01700000021",
     ("ফান্দাউক — উত্তর পাড়া", "Fandauk — north para"), ("মাসিক মাহফিল", "Monthly mahfil"), "২০০", "pending"),
    ("bk-demo-2", "m-annual-isale-sawab", "হাজী মোঃ সেলিম উদ্দিন (নমুনা)", "01700000003",
     ("ফান্দাউক — দক্ষিণ পাড়া", "Fandauk — south para"), ("বার্ষিক মাহফিল", "Annual mahfil"), "৫০০", "pending"),
    ("bk-demo-3", "m-monthly-jan", "মোঃ নুরুল হক (নমুনা)", "01700000005",
     ("ফান্দাউক — উত্তর পাড়া", "Fandauk — north para"), ("মাসিক মাহফিল", "Monthly mahfil"), "২৫০", "confirmed"),
]


class Command(BaseCommand):
    help = "Seed the fictional demo dataset (dev only)."

    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError(
                "seed_demo is disabled when DEBUG=False (it creates known-credential "
                "demo accounts). Run it only against a local development database."
            )
        persons = self._persons()
        users = self._users(persons)
        self._funds()
        self._ledger(users["accountant@demo.fandauk.local"])
        self._donations(persons)
        self._members(persons)
        self._mahfils()
        self._institutions()
        self._content()
        self._typed_content()
        self._activities_safar(persons)
        self._messaging(persons)
        self._tools_settings()
        self._audit(users)
        self.stdout.write(self.style.SUCCESS("Demo seed complete."))

    # -- sections ------------------------------------------------------
    def _persons(self):
        out = {}
        for code, bn, en, mobile, vbn, ven, kinds, projects, year in PERSONS:
            person, _ = Person.objects.update_or_create(
                code=code,
                defaults={"name_bn": bn, "name_en": en, "mobile": mobile,
                          "village_bn": vbn, "village_en": ven},
            )
            out[code] = person
            # memberships are created in _members; keep seed info attached
            person._kinds = kinds  # type: ignore[attr-defined]
            person._projects = projects  # type: ignore[attr-defined]
            person._since = year  # type: ignore[attr-defined]
        return out

    def _users(self, persons):
        out = {}
        for email, password, role, person_code, _name in STAFF:
            user, created = User.objects.get_or_create(
                username=email, defaults={"email": email}
            )
            user.email = email
            if created:
                user.set_password(password)
            user.is_active = True
            user.save()
            Profile.objects.update_or_create(
                user=user,
                defaults={"role": role, "person": persons.get(person_code) if person_code else None},
            )
            out[email] = user
        # former accountant (inactive demo account)
        former, created = User.objects.get_or_create(
            username="former-accountant@demo.fandauk.local",
            defaults={"email": "former-accountant@demo.fandauk.local"},
        )
        if created:
            former.set_password("former12345")
        former.is_active = False
        former.save()
        Profile.objects.update_or_create(
            user=former, defaults={"role": Role.ACCOUNTANT, "person": None}
        )
        return out

    def _funds(self):
        for code, bn, en, sort_order in FUNDS:
            Fund.objects.update_or_create(
                code=code, defaults={"name_bn": bn, "name_en": en, "sort_order": sort_order}
            )

    def _ledger(self, recorded_by):
        for _id, d, fund_code, kind, cat, desc, amount, source_type, ref in LEDGER:
            # Identity: (fund, kind, source) — date stays in defaults so
            # re-seeding refreshes the shifted demo dates instead of
            # duplicating rows.
            LedgerEntry.objects.update_or_create(
                fund__code=fund_code, kind=kind, source_ref=ref,
                source_type=source_type,
                defaults={
                    "date": rel(d),
                    "amount": D(amount),
                    "fund": Fund.objects.get(code=fund_code),
                    "category_bn": cat[0], "category_en": cat[1],
                    "description_bn": desc[0], "description_en": desc[1],
                    "recorded_by": recorded_by,
                },
            )

    def _donations(self, persons):
        for pcode, purpose, amount, cbn, cen, txn_ref, status_name, receipt_no, d, anonymous in DONATIONS:
            person = persons.get(pcode) if pcode and not anonymous else None
            donation, _ = Donation.objects.update_or_create(
                transaction_ref=txn_ref,
                defaults={
                    "person": person,
                    "donor_name_bn": "" if anonymous else (person.name_bn if person else ""),
                    "donor_name_en": "" if anonymous else (person.name_en if person else ""),
                    "anonymous": anonymous,
                    "mobile": person.mobile if person else "",
                    "purpose": purpose,
                    "amount": D(amount),
                    "channel_bn": cbn,
                    "channel_en": cen,
                    "channel_code": "bank" if cen == "Bank transfer" else "shurjopay",
                    "status": status_name,
                    "date": d,
                },
            )
            PaymentTransaction.objects.get_or_create(
                donation=donation, provider_txn_id=txn_ref,
                defaults={
                    "provider": "bank" if cen == "Bank transfer" else "shurjopay",
                    "status": "success" if status_name == "verified" else (
                        "failed" if status_name == "failed" else "initiated"
                    ),
                },
            )
            if receipt_no:
                Receipt.objects.get_or_create(donation=donation, defaults={"number": receipt_no})

    def _members(self, persons):
        projects = {}
        for code, bn, en, verify in PROJECTS:
            projects[code], _ = ComplexProject.objects.update_or_create(
                code=code, defaults={"name_bn": bn, "name_en": en, "verify": verify}
            )
        for person in persons.values():
            kinds = getattr(person, "_kinds", [])
            year = getattr(person, "_since", 2024)
            for kind in kinds:
                if kind == "complex":
                    for pcode in getattr(person, "_projects", []):
                        Membership.objects.get_or_create(
                            person=person, kind="complex", project=projects[pcode],
                            defaults={
                                "since_bn": f"{year} থেকে", "since_en": f"Since {year}",
                                "since_year": year,
                            },
                        )
                else:
                    Membership.objects.get_or_create(
                        person=person, kind=kind, project__isnull=True,
                        defaults={
                            "since_bn": f"{year} থেকে", "since_en": f"Since {year}",
                            "since_year": year,
                        },
                    )
        for code, bn, en, tbn, ten, members in COMMITTEES:
            committee, _ = Committee.objects.update_or_create(
                code=code,
                defaults={"name_bn": bn, "name_en": en, "term_bn": tbn, "term_en": ten},
            )
            for pcode, rbn, ren in members:
                CommitteeMembership.objects.get_or_create(
                    committee=committee, person=persons[pcode],
                    defaults={"role_bn": rbn, "role_en": ren},
                )
        # membership applications (inbox)
        apps = [
            ("lifetime", [], "মোঃ সাকিব হাসান (নমুনা)", "01700000021", "ফান্দাউক — উত্তর পাড়া",
             "ফান্দাউক — উত্তর পাড়া থেকে আবেদন করেছেন।", "pending"),
            ("complex", ["library-project"], "মোঃ রুবেল মিয়া (নমুনা)", "01700000022", "",
             "পাঠাগার প্রকল্পে সদস্য হতে আবেদন করেছেন।", "pending"),
            ("complex", ["orphan-fund-project", "complex-building"], "মোঃ ইমরান হোসেন (নমুনা)", "01700000009", "",
             "এতিম তহবিল ও কমপ্লেক্স ভবন প্রকল্পে অনুমোদিত।", "approved"),
        ]
        for typ, pcodes, name, mobile, village, note, status_name in apps:
            app, _ = MembershipApplication.objects.get_or_create(
                name=name, mobile=mobile, type=typ,
                defaults={"village": village, "note": note, "consent": True, "status": status_name},
            )
            if pcodes:
                app.projects.set([projects[c] for c in pcodes])

    def _mahfils(self):
        for code, slot_code, typ, dcode, dist, d, time_label, title, venue, status_name, verify in MAHFILS:
            mahfil, _ = Mahfil.objects.update_or_create(
                code=code,
                defaults={
                    "title_bn": title[0], "title_en": title[1], "type": typ,
                    "district_code": dcode, "district_bn": dist[0], "district_en": dist[1],
                    "date": rel(d), "venue_bn": venue[0], "venue_en": venue[1],
                    "time_label": time_label, "status": status_name, "verify": verify,
                },
            )
            if slot_code:
                MahfilSlot.objects.get_or_create(code=slot_code, defaults={"mahfil": mahfil})
        for code, mcode, name, mobile, village, event, attendees, status_name in BOOKINGS:
            BookingRequest.objects.update_or_create(
                code=code,
                defaults={
                    "mahfil": Mahfil.objects.filter(code=mcode).first(),
                    "name": name, "mobile": mobile,
                    "village_bn": village[0], "village_en": village[1],
                    "event_type_bn": event[0], "event_type_en": event[1],
                    "expected_attendance": attendees, "status": status_name,
                },
            )

    def _content(self):
        # Pages
        for slug, bn, en, status_name, verify in [
            ("about", "পরিচিতি", "About the Darbar", "published", False),
            ("history", "ইতিহাস", "History", "published", True),
            ("winter-assistance", "শীতকালীন সহায়তা (খসড়া)", "Winter assistance (draft copy)", "draft", False),
        ]:
            Page.objects.update_or_create(
                slug=slug,
                defaults={"title_bn": bn, "title_en": en, "status": status_name, "verify": verify},
            )
        # Notices (slug, category, pinned, date_label, title, body, institution slug)
        notices = [
            ("annual-mahfil-preparation-meeting", "meeting", True, ("১২ ডিসেম্বর ২০২৬", "12 December 2026"),
             ("বার্ষিক মাহফিলের প্রস্তুতি সভা", "Preparation meeting for the annual mahfil"),
             ("আগামী সভায় সকল কমিটির সদস্যদের উপস্থিত থাকার জন্য অনুরোধ করা হলো। সভায় মাহফিলের সার্বিক প্রস্তুতি, স্লট বিন্যাস ও দায়িত্ব বণ্টন নিয়ে আলোচনা হবে।",
              "All committee members are requested to attend the upcoming meeting. The overall preparation of the mahfil, slot arrangement and division of responsibilities will be discussed."), None),
            ("madrasa-admissions-open", "madrasa", False, ("৮ ডিসেম্বর ২০২৬", "8 December 2026"),
             ("মাদ্রাসায় ভর্তি চলছে", "Admissions open at the madrasa"),
             ("হাফিজী ও আলিয়া বিভাগে নতুন শিক্ষাবর্ষের ভর্তি শুরু হয়েছে। বিস্তারিত তথ্যের জন্য মাদ্রাসা অফিসে যোগাযোগ করুন।",
              "Admissions for the new session have begun in the Hifzi and Alia sections. Please contact the madrasa office for details."), "hafizi-madrasa"),
            ("village-meeting-schedule", "meeting", False, ("২ ডিসেম্বর ২০২৬", "2 December 2026"),
             ("গ্রামভিত্তিক সভার সময়সূচি প্রকাশ", "Village meeting schedule published"),
             ("এই মাসের গ্রামভিত্তিক সভার তালিকা কার্যক্রম পৃষ্ঠায় দেওয়া হয়েছে। সংশ্লিষ্ট গ্রামের দায়িত্বশীলদের নির্দিষ্ট তারিখে উপস্থিত থাকার অনুরোধ করা হলো।",
              "This month's village meeting list is available on the activities page. Responsible persons of each village are requested to attend on their scheduled dates."), None),
            ("monthly-mahfil-december-date", "mahfil", False, ("২৮ নভেম্বর ২০২৬", "28 November 2026"),
             ("ডিসেম্বর মাসের মাহফিলের তারিখ ঘোষণা", "December mahfil date announced"),
             ("এই মাসের মাসিক মাহফিল ১৯ ডিসেম্বর, শুক্রবার বিকেল ৩টায় দরবার শরীফ প্রাঙ্গণে অনুষ্ঠিত হবে। খালি স্লটের জন্য মাহফিল ক্যালেন্ডার থেকে বুকিংয়ের অনুরোধ পাঠান।",
              "This month's monthly mahfil will be held on Friday 19 December at 3 PM at the Darbar premises. To request an open slot, use the mahfil calendar."), None),
            ("alia-madrasa-annual-program", "madrasa", False, ("২০ নভেম্বর ২০২৬", "20 November 2026"),
             ("আলিয়া মাদ্রাসার বার্ষিক অনুষ্ঠান", "Alia Madrasa annual program"),
             ("আলিয়া মাদ্রাসার বার্ষিক অনুষ্ঠানের প্রস্তুতি চলছে। অভিভাবক ও শুভানুধ্যায়ীদের উপস্থিতি কামনা করা হয়। [তারিখ যাচাই প্রয়োজন]",
              "Preparations for the Alia Madrasa annual program are under way. Guardians and well-wishers are cordially invited. [Date to be verified]"), "alia-madrasa"),
        ]
        notice_dates = {
            "annual-mahfil-preparation-meeting": date(2026, 12, 12),
            "madrasa-admissions-open": date(2026, 12, 8),
            "village-meeting-schedule": date(2026, 12, 2),
            "monthly-mahfil-december-date": date(2026, 11, 28),
            "alia-madrasa-annual-program": date(2026, 11, 20),
        }
        for idx, (slug, cat, pinned, dl, title, body, inst_slug) in enumerate(notices):
            Notice.objects.update_or_create(
                slug=slug,
                defaults={
                    "kind": "notice", "status": "published", "published_at": timezone.now(),
                    "date": rel(notice_dates.get(slug)),
                    "category": cat, "pinned": pinned, "sort_order": idx,
                    "date_label_bn": dl[0], "date_label_en": dl[1],
                    "title_bn": title[0], "title_en": title[1],
                    "body_bn": body[0], "body_en": body[1],
                    "institution": Institution.objects.filter(slug=inst_slug).first() if inst_slug else None,
                },
            )
        # Sample blog post (Article kind=blog, served at /blog).
        Notice.objects.update_or_create(
            slug="winter-assistance-2026",
            defaults={
                "kind": "blog", "status": "published", "published_at": timezone.now(),
                "category": "general", "pinned": False, "sort_order": 0,
                "date": rel(date(2026, 12, 10)),
                "date_label_bn": "১০ ডিসেম্বর ২০২৬", "date_label_en": "10 December 2026",
                "title_bn": "শীতকালীন সহায়তা কার্যক্রমের প্রস্তুতি",
                "title_en": "Preparing the winter assistance program",
                "excerpt_bn": "এই শীতে দরবারের পক্ষ থেকে অসহায় পরিবারের মধ্যে শীতবস্ত্র বিতরণের পরিকল্পনা ও অংশগ্রহণের উপায়।",
                "excerpt_en": "How the Darbar is preparing to distribute winter clothing to families in need this season, and how to take part.",
                "body_bn": "প্রতি বছরের মতো এ বছরও শীতকালীন সহায়তা কার্যক্রমের প্রস্তুতি চলছে। স্বেচ্ছাসেবক ও দাতাদের অংশগ্রহণের জন্য যোগাযোগ পৃষ্ঠা থেকে বার্তা পাঠানোর অনুরোধ করা হলো।",
                "body_en": "Preparations are under way for this year's winter assistance program, as every year. Volunteers and donors are invited to get in touch via the contact page.",
                "institution": None,
            },
        )
        # Gallery albums (album_id, year, category, title, media[(kind,label_bn,label_en,duration,consent,tone)])
        albums = [
            ("annual-mahfil-2026", "2026", "mahfil", ("বার্ষিক মাহফিল ২০২৬", "Annual Mahfil 2026"), [
                ("image", "মাহফিলের মঞ্চসজ্জা", "Mahfil stage decoration", "", False, "emerald"),
                ("video", "প্রধান বক্তার বয়ান (সংক্ষিপ্ত)", "Keynote address (excerpt)", "12:40", False, "deep"),
                ("image", "মেহমানদের সমাগম", "Guests gathering", "", False, "sand"),
                ("image", "শিক্ষার্থীদের প্যারেড (অনুমতিক্রমে)", "Students' parade (with consent)", "", True, "accent"),
            ]),
            ("safar-mushapur-2025", "2025", "safar", ("সফর — মুছাপুর ২০২৫", "Safar — Mushapur 2025"), [
                ("image", "যাত্রার প্রস্তুতি", "Departure preparations", "", False, "paper"),
                ("image", "সফর দলের ছবি", "The safar group", "", False, "emerald"),
                ("video", "সফরের স্মৃতি", "Safar memories", "3:05", False, "deep"),
            ]),
            ("hafizi-madrasa-2026", "2026", "institution", ("হাফিজী মাদ্রাসা ২০২৬", "Hafizi Madrasa 2026"), [
                ("image", "সকালের সবক (অনুমতিক্রমে)", "Morning lesson (with consent)", "", True, "sand"),
                ("image", "মাদ্রাসা ভবন", "Madrasa building", "", False, "emerald"),
                ("image", "হিফজ সমাপনী অনুষ্ঠান (অনুমতিক্রমে)", "Hifz completion ceremony (with consent)", "", True, "accent"),
            ]),
            ("monthly-mahfil-2024", "2024", "mahfil", ("মাসিক মাহফিল ২০২৪", "Monthly Mahfils 2024"), [
                ("image", "জিকির মজলিস", "Zikir majlis", "", False, "deep"),
                ("video", "মোনাজাতের দৃশ্য", "Closing prayer", "5:22", False, "emerald"),
            ]),
        ]
        for album_id, year, cat, title, media in albums:
            album, _ = GalleryAlbum.objects.update_or_create(
                album_id=album_id,
                defaults={"title_bn": title[0], "title_en": title[1], "year": year, "category": cat},
            )
            if not album.media.exists():
                for kind, lbn, len_, dur, consent, tone in media:
                    GalleryMedia.objects.create(
                        album=album, kind=kind, label_bn=lbn, label_en=len_,
                        duration_label=dur, guardian_consent=consent, tone=tone,
                    )
        # Contact messages (inbox contacts)
        for name, mobile, message, status_name in [
            ("মোঃ আব্দুল্লাহ আল মামুন (নমুনা)", "01700000004",
             "অনলাইন দানের পাশাপাশি ব্যাংক ট্রান্সফারের বিবরণ জানতে চেয়েছেন।", "new"),
            ("মোসাঃ আয়েশা বেগম (নমুনা)", "01700000010",
             "হাফিজী বিভাগে ভর্তির সময়সূচি জানতে চেয়েছেন।", "new"),
            ("মোঃ কামাল উদ্দিন (নমুনা)", "01700000011",
             "খালি স্লটের জন্য করণীয় জানতে চেয়েছেন — উত্তর দেওয়া হয়েছে।", "read"),
        ]:
            ContactMessage.objects.get_or_create(
                name=name, mobile=mobile, message=message, defaults={"status": status_name}
            )
        # Composite settings (frontend-shaped blobs)
        settings_data = {
            "home_intro": {
                "bn": "ব্রাহ্মণবাড়িয়ার নাসিরনগর উপজেলার ফান্দাউক গ্রামে অবস্থিত এই দরবার দীনি শিক্ষা, যিকির ও মানবসেবার এক কেন্দ্র।",
                "en": "Located in Fandauk village of Nasirnagar upazila, Brahmanbaria, this Darbar is a centre of religious education, zikir and service to humanity.",
            },
            "contact_info": {
                "address": {"bn": "ফান্দাউক, নাসিরনগর, ব্রাহ্মণবাড়িয়া", "en": "Fandauk, Nasirnagar, Brahmanbaria"},
                "phones": [],
                "phonesNeedVerification": True,
                "email": {"bn": "", "en": ""},
                "officeHours": {"bn": "", "en": ""},
                "officeHoursNeedVerification": True,
                "mapQuery": "Fandauk, Nasirnagar, Brahmanbaria",
            },
            "bank_details": {
                "bankName": {"bn": "", "en": ""},
                "accountName": {"bn": "", "en": ""},
                "accountNo": "",
                "branch": {"bn": "", "en": ""},
                "verify": True,
            },
            "about_content": {
                "intro": [
                    {"bn": "ব্রাহ্মণবাড়িয়ার নাসিরনগর উপজেলার ফান্দাউক গ্রামে অবস্থিত এই দরবার দীনি শিক্ষা, যিকির ও মানবসেবার এক কেন্দ্র। এখানে নিয়মিত মাহফিল, গ্রামভিত্তিক সভা ও শিক্ষাপ্রতিষ্ঠানের কার্যক্রম পরিচালিত হয়।",
                     "en": "Located in Fandauk village of Nasirnagar upazila, Brahmanbaria, this Darbar is a centre of religious education, zikir and service to humanity. Regular mahfils, village meetings and educational institution activities are held here."},
                    {"bn": "মাসিক ও বাৎসরিক মাহফিল, গ্রামভিত্তিক সভা, ওয়াজ ও জিকির মজলিস নিয়মিত অনুষ্ঠিত হয়। এছাড়া দূরবর্তী এলাকায় সফর ও প্রচার কার্যক্রমও দরবারের নিয়মিত উদ্যোগের অংশ।",
                     "en": "Monthly and annual mahfils, village meetings, and waz and zikir gatherings are held regularly. Safar and outreach to distant areas are also part of the Darbar's regular work."},
                ],
                "location": [
                    {"bn": "ঠিকানা: ফান্দাউক, নাসিরনগর, ব্রাহ্মণবাড়িয়া।", "en": "Address: Fandauk, Nasirnagar, Brahmanbaria."}
                ],
                "leadership": [
                    {
                        "name": {"bn": "মাওলানা মুফতী সৈয়দ সালেহ আহমাদ মামুন আল-হোসাইনী", "en": "Maulana Mufti Syed Saleh Ahmad Mamun Al-Hossaini"},
                        "role": {"bn": "বর্তমান পীর সাহেব", "en": "Present Pir Sahib"},
                        "verify": True,
                    }
                ],
                "aims": [
                    {"bn": "শরীয়ত, তরীকত, হাকীকত ও মারেফাতের আলোকে জীবন গঠনের দাওয়াত।",
                     "en": "An invitation to build life in the light of Shariah, Tariqah, Haqiqat and Marifah."}
                ],
                "organisations": [
                    {"bn": "বাংলাদেশ আঞ্জুমানে খাদিমুল ইসলাম", "en": "Bangladesh Anjumane Khadimul Islam"},
                    {"bn": "যুব খাদিমুল ইসলাম", "en": "Jubo Khadimul Islam"},
                    {"bn": "ইসলামী ছাত্র মহল", "en": "Islami Chhatra Mahal"},
                ],
            },
            "history_entries": [
                {"id": "history-1", "verify": True,
                 "dateLabel": {"bn": "প্রায় এক শতাব্দী আগে", "en": "About a century ago"},
                 "title": {"bn": "ফান্দাউকে বসতি স্থাপন", "en": "Settling in Fandauk"},
                 "body": {"bn": "সিপাহসালার সৈয়দ নাছির উদ্দিন (রহ.)-এর বংশধর সৈয়দ আফতাব উদ্দিন সাহেব নাছিরপুর থেকে এসে ফান্দাউকে বসতি স্থাপন করেন।",
                          "en": "Syed Aftab Uddin, a descendant of Sipahsalar Syed Nasir Uddin (R.), came from Nasirpur and settled in Fandauk."}},
                {"id": "history-2", "verify": True,
                 "dateLabel": {"bn": "পরবর্তী সময়", "en": "The period that followed"},
                 "title": {"bn": "দাওয়াতের বিস্তার", "en": "The spread of the invitation"},
                 "body": {"bn": "হযরত সৈয়দ আব্দুস সাত্তার (রহ.) ও হযরত সৈয়দ নাছিরুল হক মাছুম (রহ.)-এর মাধ্যমে দরবারের দাওয়াত বিস্তৃত হয়।",
                          "en": "Through Hazrat Syed Abdus Sattar (R.) and Hazrat Syed Nasirul Haque Masum (R.), the Darbar's invitation spread widely."}},
                {"id": "history-3", "verify": True,
                 "dateLabel": {"bn": "১৯৫৯", "en": "1959"},
                 "title": {"bn": "আলিয়া মাদ্রাসা প্রতিষ্ঠা", "en": "Founding of the Alia Madrasa"},
                 "body": {"bn": "ফান্দাউক মদিনাতুল উলুম আলিয়া মাদরাসা প্রতিষ্ঠা।",
                          "en": "Fandauk Madinat-ul-Ulum Alia Madrasa was founded."}},
                {"id": "history-4", "verify": True,
                 "dateLabel": {"bn": "১৯৮৬", "en": "1986"},
                 "title": {"bn": "হাফিজিয়া মাদ্রাসা প্রতিষ্ঠা", "en": "Founding of the Hafizia Madrasa"},
                 "body": {"bn": "ফান্দাউক মদিনাতুল উলুম হাফিজিয়া মাদরাসা প্রতিষ্ঠা।",
                          "en": "Fandauk Madinat-ul-Ulum Hafizia Madrasa was founded."}},
            ],
            "publish_totals": False,
            "office_note": {"bn": "", "en": ""},
        }
        for key, value in settings_data.items():
            SiteSetting.objects.update_or_create(key=key, defaults={"value": value})

    def _typed_content(self):
        """Typed Leadership/History rows mirroring the composite JSON,
        plus districts/dhikrs/committee-types for the DB-backed tools."""
        from apps.content.models import HistoryEntry, LeadershipEntry
        from apps.core.models import SiteSetting as _SS
        from apps.islamic_tools.models import Dhikr, District
        from apps.islamic_tools.views import DHIKRS, DISTRICTS
        from apps.members.models import CommitteeType

        about = _SS.objects.filter(key="about_content").first()
        leadership = (about.value or {}).get("leadership", []) if about else []
        for idx, entry in enumerate(leadership):
            LeadershipEntry.objects.update_or_create(
                name_en=entry["name"]["en"],
                defaults={
                    "name_bn": entry["name"]["bn"],
                    "role_bn": entry["role"]["bn"],
                    "role_en": entry["role"]["en"],
                    "verify": bool(entry.get("verify")),
                    "sort_order": idx,
                },
            )
        hist = _SS.objects.filter(key="history_entries").first()
        for idx, entry in enumerate((hist.value or []) if hist else []):
            HistoryEntry.objects.update_or_create(
                date_label_en=entry["dateLabel"]["en"],
                title_en=entry["title"]["en"],
                defaults={
                    "date_label_bn": entry["dateLabel"]["bn"],
                    "title_bn": entry["title"]["bn"],
                    "body_bn": entry["body"]["bn"],
                    "body_en": entry["body"]["en"],
                    "verify": bool(entry.get("verify")),
                    "sort_order": idx,
                },
            )
        for idx, d in enumerate(DISTRICTS):
            District.objects.update_or_create(
                code=d["id"],
                defaults={
                    "name_bn": d["name"]["bn"], "name_en": d["name"]["en"],
                    "latitude": d["latitude"], "longitude": d["longitude"],
                    "sort_order": idx, "is_published": True,
                },
            )
        for idx, dh in enumerate(DHIKRS):
            Dhikr.objects.update_or_create(
                name_en=dh["name"]["en"],
                defaults={
                    "arabic": dh["arabic"],
                    "name_bn": dh["name"]["bn"],
                    "verify": dh.get("verify", True),
                    "sort_order": idx, "is_published": True,
                },
            )
        for slug, bn, en in [
            ("complex-management", "কমপ্লেক্স পরিচালনা কমিটি", "Complex management committee"),
            ("general", "সাধারণ কমিটি", "General committee"),
            ("seva", "খেদমত কমিটি", "Service (seva) committee"),
        ]:
            CommitteeType.objects.update_or_create(
                slug=slug, defaults={"name_bn": bn, "name_en": en}
            )

    def _activities_safar(self, persons):
        acts = [
            ("sample-activity-1", "village", ("গ্রামভিত্তিক সভা — কেন্দ্রীয় পাড়া", "Village meeting — central para"),
             ("আগামী শুক্রবার, বাদ জুমা", "Next Friday, after Jumu'ah"), ("দরবার শরীফ", "Darbar Sharif"), None),
            ("sample-activity-2", "village", ("গ্রামভিত্তিক সভা — উত্তর পাড়া", "Village meeting — north para"),
             ("আগামী শনিবার, বাদ মাগরিব", "Next Saturday, after Maghrib"), ("ফান্দাউক দরবার শরীফ", "Fandauk Darbar Sharif"), None),
            ("sample-activity-3", "darbar", ("মাহফিল প্রস্তুতি কার্যক্রম", "Mahfil preparation activities"),
             ("প্রতিদিন বিকেল থেকে", "Daily from afternoon"), ("দরবার শরীফ প্রাঙ্গণ", "Darbar Sharif premises"), None),
            ("sample-activity-4", "recurring", ("দ্বিমাসিক জিকির মজলিস", "Bimonthly zikir majlis"),
             ("মাসের দ্বিতীয় বৃহস্পতিবার", "Second Thursday of the month"), ("দরবার শরীফ প্রাঙ্গণ", "Darbar Sharif premises"), ("দ্বিমাসিক", "Bimonthly")),
            ("sample-activity-5", "recurring", ("ত্রৈমাসিক পর্যালোচনা সভা", "Quarterly review meeting"),
             ("ত্রৈমাসিকের শেষ শুক্রবার", "Last Friday of the quarter"), ("ফান্দাউক দরবার শরীফ", "Fandauk Darbar Sharif"), ("ত্রৈমাসিক", "Quarterly")),
            ("sample-activity-6", "village", ("গ্রামভিত্তিক সভা — দক্ষিণ পাড়া", "Village meeting — south para"),
             ("আগামী রবিবার, বাদ আসর", "Next Sunday, after Asr"), ("ফান্দাউক দরবার শরীফ", "Fandauk Darbar Sharif"), None),
            ("sample-activity-7", "darbar", ("দরবার পরিষ্কার-পরিচ্ছন্নতা কার্যক্রম", "Darbar cleaning activity"),
             ("প্রতি শুক্রবার সকাল ৯টা", "Every Friday at 9 AM"), ("দরবার শরীফ প্রাঙ্গণ", "Darbar Sharif premises"), None),
            ("sample-activity-8", "recurring", ("মাসিক পর্যালোচনা সভা", "Monthly review meeting"),
             ("প্রতি মাসের শেষ শনিবার", "Last Saturday of every month"), ("দরবার শরীফ", "Darbar Sharif"), ("মাসিক", "Monthly")),
        ]
        for code, cat, title, dl, venue, rec in acts:
            Activity.objects.update_or_create(
                code=code,
                defaults={
                    "category": cat, "title_bn": title[0], "title_en": title[1],
                    "date_label_bn": dl[0], "date_label_en": dl[1],
                    "venue_bn": venue[0], "venue_en": venue[1],
                    "recurrence_bn": rec[0] if rec else "", "recurrence_en": rec[1] if rec else "",
                },
            )
        trips = [
            ("mushapur", "upcoming", ("মুছাপুর", "Mushapur"),
             ("[তারিখ শীঘ্রই ঘোষণা হবে]", "[Date to be announced]"),
             ("ফান্দাউক থেকে মুছাপুর (যাতায়াতের ব্যবস্থা যাচাই প্রয়োজন)", "Fandauk to Mushapur (transport to be verified)"),
             ("খরচ জানতে যোগাযোগ করুন", "Contact office for cost"), ("আসন জানতে যোগাযোগ করুন", "Contact office for seats"),
             ("সফরে অংশগ্রহণে আগ্রহীদের নিবন্ধনের অনুরোধ পাঠান। নিশ্চিতকরণের জন্য দরবার থেকে কল করা হবে।",
              "Those wishing to join the safar are requested to register. The Darbar will call to confirm."), True, 45),
            ("mushapur-2025", "past", ("মুছাপুর", "Mushapur"),
             ("২০২৫ [সঠিক তারিখ যাচাই প্রয়োজন]", "2025 [exact date to be verified]"),
             ("ফান্দাউক থেকে মুছাপুর", "Fandauk to Mushapur"),
             ("খরচ জানতে যোগাযোগ করুন", "Contact office for cost"), ("আসন জানতে যোগাযোগ করুন", "Contact office for seats"),
             ("২০২৫ সালের সফর সম্পন্ন হয়েছে।", "The 2025 safar has been completed."), True, 52),
        ]
        trip_objs = {}
        for slug, status_name, dest, dl, route, cost, seats, note, verify, expected in trips:
            trip, _ = SafarTrip.objects.update_or_create(
                slug=slug,
                defaults={
                    "destination_bn": dest[0], "destination_en": dest[1],
                    "date_label_bn": dl[0], "date_label_en": dl[1],
                    "route_label_bn": route[0], "route_label_en": route[1],
                    "cost_label_bn": cost[0], "cost_label_en": cost[1],
                    "seats_label_bn": seats[0], "seats_label_en": seats[1],
                    "note_bn": note[0], "note_en": note[1],
                    "status": status_name, "verify": verify,
                    # registered_count/collected are DERIVED from the
                    # participant rows below — never fabricated.
                    "expected_count": expected,
                },
            )
            trip_objs[slug] = trip
        participants = [
            ("demo-donor", 4500, 4500), ("p-selim", 4500, 4500), ("p-ayesha", 4500, 4500),
            ("p-tanvir", 4500, 2000), ("p-abdullah", 4500, 0), ("p-imran", 4500, 0),
            ("p-rafikul", 4500, 4500), ("p-kamal", 4500, 7000),
        ]
        for pcode, due, paid in participants:
            SafarParticipant.objects.update_or_create(
                trip=trip_objs["mushapur"], person=persons[pcode],
                defaults={"due": D(due), "paid": D(paid)},
            )
        for label, amount, posted in [
            (("বাস ভাড়া (আনুমানিক)", "Bus hire (estimate)"), 8000, False),
            (("খাবার (আনুমানিক)", "Meals (estimate)"), 6000, False),
        ]:
            SafarExpense.objects.get_or_create(
                trip=trip_objs["mushapur"], label_bn=label[0],
                defaults={"label_en": label[1], "amount": D(amount), "posted": posted},
            )
        SafarRegistration.objects.get_or_create(
            trip=trip_objs["mushapur"], name="মোঃ তানভীর হাসান (নমুনা)", mobile="01700000007",
            defaults={"party_size": 2, "status": "pending",
                      "note": "সঙ্গীসহ নিবন্ধনের অনুরোধ পাঠিয়েছেন। Requested registration with a companion."},
        )

    def _institutions(self):
        rows = [
            ("hafizi-madrasa", ("হাফিজী মাদ্রাসা", "Hafizi Madrasa"),
             ("কুরআন হিফজ ও প্রাথমিক শিক্ষা — এতিম ও শিক্ষার্থীদের আবাসিক সুবিধাসহ।",
              "Quran memorization and primary education, with residential facilities for orphans and students."),
             ("১৯৮৬ সালে ফান্দাউক মদিনাতুল উলুম হাফিজিয়া মাদরাসা প্রতিষ্ঠিত হয়।",
              "Fandauk Madinat-ul-Ulum Hafizia Madrasa was founded in 1986."),
             [("হিফজ বিভাগ", "Hifz section"), ("নাজেরা বিভাগ", "Nazera section"),
              ("মক্তব বিভাগ", "Maktab section"), ("প্রাথমিক শিক্ষা", "Primary education")],
             ("আবাসিক শিক্ষার্থীসহ (নমুনা সংখ্যা)", "incl. residential students (demo count)")),
            ("alia-madrasa", ("আলিয়া মাদ্রাসা", "Alia Madrasa"),
             ("সাধারণ শিক্ষার পাশাপাশি ইসলামি শিক্ষায় সুষম পাঠ্যক্রম।",
              "A balanced curriculum combining general studies with Islamic education."),
             ("১৯৫৯ সালে ফান্দাউক মদিনাতুল উলুম আলিয়া মাদরাসা প্রতিষ্ঠিত হয়।",
              "Fandauk Madinat-ul-Ulum Alia Madrasa was founded in 1959."),
             [("প্রাথমিক স্তর", "Primary level"), ("মাধ্যমিক স্তর", "Secondary level"),
              ("উচ্চমাধ্যমিক স্তর", "Higher secondary level")], None),
            ("other-institutions", ("অন্যান্য প্রতিষ্ঠান", "Other Institutions"),
             ("দরবারের অন্যান্য শিক্ষা ও সেবামূলক উদ্যোগের বিবরণ এখানে থাকবে।",
              "Details of the Darbar's other educational and service initiatives will appear here."),
             ("দরবারের অন্যান্য প্রতিষ্ঠানসমূহের ইতিহাস ধারাবাহিকভাবে যুক্ত হবে।",
              "The history of the Darbar's other institutions will be added in due course."),
             [], None),
        ]
        for slug, name, summary, history, classes, students in rows:
            Institution.objects.update_or_create(
                slug=slug,
                defaults={
                    "name_bn": name[0], "name_en": name[1],
                    "summary_bn": summary[0], "summary_en": summary[1],
                    "details": [{"bn": summary[0], "en": summary[1]}],
                    "history_line_bn": history[0], "history_line_en": history[1],
                    "classes_list": [{"bn": b, "en": e} for b, e in classes],
                    "classes_verify": True,
                    "contact_note_bn": "বিস্তারিত তথ্যের জন্য দরবারের কেন্দ্রীয় অফিসে যোগাযোগ করুন।",
                    "contact_note_en": "For details, please contact the Darbar's central office.",
                    "students_label_bn": students[0] if students else "",
                    "students_label_en": students[1] if students else "",
                },
            )

    def _messaging(self, persons):
        contacts_data = [
            ("demo-donor", ["sms", "whatsapp"], True), ("p-rafikul", ["sms", "whatsapp"], True),
            ("p-selim", ["sms"], True), ("p-abdullah", ["whatsapp"], True),
            ("p-nurul", ["sms"], True), ("p-yasin", ["sms", "whatsapp"], True),
            ("p-tanvir", ["whatsapp"], True), ("p-shahjahan", ["sms"], True),
            ("p-imran", ["sms"], False), ("p-ayesha", ["sms", "whatsapp"], True),
            ("p-kamal", ["whatsapp"], True),
        ]
        for code, channels, opted in contacts_data:
            Contact.objects.update_or_create(
                person=persons[code], defaults={"channels": channels, "opted_in": opted}
            )
        for title, channel, status_name, sent in [
            (("ডিসেম্বর মাসিক মাহফিলের ঘোষণা", "December monthly mahfil announcement"), "sms", "sent", "2026-12-01"),
            (("শীতকালীন সহায়তা তহবিলের আহ্বান", "Winter assistance fund appeal"), "whatsapp", "sent", "2026-11-24"),
            (("বার্ষিক মাহফিল প্রস্তুতি সভার নোটিশ", "Annual mahfil preparation meeting notice"), "sms", "draft", None),
        ]:
            defaults = {
                "channel": channel, "status": status_name,
                # Counters derive from actual MessageDelivery rows below
                # — never fabricated totals.
                "recipients": 0, "delivered": 0,
            }
            if sent:
                defaults["sent_at"] = timezone.make_aware(
                    timezone.datetime.combine(rel(sent), timezone.datetime.min.time()).replace(hour=9)
                )
            campaign, _ = Campaign.objects.update_or_create(
                title_bn=title[0], title_en=title[1], channel=channel, defaults=defaults
            )
            if status_name == "sent":
                audience = [
                    contact for contact in Contact.objects.filter(opted_in=True)
                    .select_related("person")
                    if channel in (contact.channels or [])
                ]
                deliveries = []
                for i, contact in enumerate(audience):
                    delivery, _ = MessageDelivery.objects.update_or_create(
                        campaign=campaign, contact=contact,
                        # Most rows delivered, a few only accepted — an
                        # honest funnel, not a 100% fantasy.
                        defaults={"status": "delivered" if i % 5 else "sent"},
                    )
                    deliveries.append(delivery)
                campaign.recipients = len(deliveries)
                campaign.delivered = sum(
                    1 for d in deliveries if d.status == "delivered"
                )
                campaign.save(update_fields=["recipients", "delivered"])

    def _tools_settings(self):
        PrayerSetting.objects.update_or_create(
            pk=1,
            defaults={
                "method_label_bn": "করাচি পদ্ধতি (হানাফি আসর)",
                "method_label_en": "Karachi method (Hanafi Asr)",
                "hijri_offset_days": 0,
            },
        )
        NisabRate.objects.get_or_create(
            effective_date=rel(date(2026, 12, 1)),
            defaults={"gold_per_gram": D("14500"), "silver_per_gram": D("170"), "verify": True},
        )

    def _audit(self, users):
        entries = [
            ("accountant@demo.fandauk.local", "finance",
             ("দান যাচাই করে হিসাবপত্রে পোস্ট করা হয়েছে", "Donation verified and posted to accounts"),
             ("RCP-2026-914 — হাফিজিয়া মাদ্রাসা", "RCP-2026-914 — Hafizi Madrasa"), "2026-12-12T10:20:00"),
            ("editor@demo.fandauk.local", "content",
             ("নোটিশ প্রকাশ করা হয়েছে", "Notice published"),
             ("বার্ষিক মাহফিলের প্রস্তুতি সভা", "Annual mahfil preparation meeting"), "2026-12-11T15:02:00"),
            ("super@demo.fandauk.local", "user",
             ("ব্যবহারকারীর ভূমিকা পরিবর্তন করা হয়েছে", "User role changed"),
             ("editor@demo — content_editor", "editor@demo — content_editor"), "2026-12-10T09:12:00"),
            ("accountant@demo.fandauk.local", "finance",
             ("প্রতিষ্ঠানের আয় প্রধান হিসাবপত্রে পোস্ট করা হয়েছে", "Institution income posted to main accounts"),
             ("হাফিজী মাদ্রাসা — led-03", "Hafizi Madrasa — led-03"), "2026-12-08T13:45:00"),
            ("editor@demo.fandauk.local", "mahfil",
             ("মাহফিল বুকিং নিশ্চিত করা হয়েছে", "Mahfil booking confirmed"),
             ("জানুয়ারি মাসিক মাহফিল (নমুনা)", "January monthly mahfil (demo)"), "2026-12-05T08:30:00"),
            ("accountant@demo.fandauk.local", "finance",
             ("ব্যয়ের এন্ট্রি যোগ করা হয়েছে", "Expense entry added"),
             ("VCH-2026-121 — এতিমদের খাবার", "VCH-2026-121 — orphan meals"), "2026-12-03T17:18:00"),
            ("super@demo.fandauk.local", "settings",
             ("যাকাত নিসাবের হার আপডেট করা হয়েছে (নমুনা)", "Zakat nisab rates updated (demo)"),
             ("স্বর্ণ ৳১৪,৫০০/গ্রাম", "Gold ৳14,500/g"), "2026-12-01T09:00:00"),
            ("editor@demo.fandauk.local", "content",
             ("সদস্যপদ আবেদন অনুমোদন করা হয়েছে", "Membership application approved"),
             ("মোঃ ইমরান হোসেন (নমুনা)", "Md. Imran Hossain (Demo)"), "2026-11-28T11:26:00"),
        ]
        for email, kind, action, target, _at in entries:
            if AuditLog.objects.filter(action_bn=action[0], actor=users[email]).exists():
                continue
            AuditLog.objects.create(
                actor=users[email], kind=kind,
                action_bn=action[0], action_en=action[1],
                target_bn=target[0], target_en=target[1],
            )
