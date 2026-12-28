"""Editorial baseline — the approved design copy, seeded as CMS data.

``manage.py seed_editorial`` inserts these composite-setting documents
via ``get_or_create`` (admin edits are never clobbered; re-running is
a no-op). This is the deploy-time replacement for the removed frontend
template-fallbacks: a fresh production DB renders this baseline, admins
correct it in the CMS, and an unseeded DB renders honest emptiness —
never invented stats presented as fact.

Source of truth: the approved design template copy, mirrored in
``apps/web/src/features/content/mock.ts`` / ``lib/template-data.ts``.
Do NOT add unverified figures here — this module ships to production.
"""

EDITORIAL_BASELINE: dict = {
    # ------------------------------------------------------------------
    # Home hero
    # ------------------------------------------------------------------
    "hero_content": {
        "badges": {
            "location": {
                "bn": "নাসিরনগর • ব্রাহ্মণবাড়িয়া • বাংলাদেশ",
                "en": "Nasirnagar • Brahmanbaria • Bangladesh",
            },
            "established": {"bn": "প্রতিষ্ঠা ১৮৭৫", "en": "Est. 1875"},
        },
        "title": {"bn": "ফান্দাউক", "en": "Fandauk"},
        "titleAccent": {"bn": "দরবার শরীফ", "en": "Darbar Sharif"},
        "subtitle": {
            "bn": "শরীয়ত, মারেফত ও মানবতার সেবায় নিবেদিত দেড় শতাব্দীর আস্তানা — কামিল মাদরাসা, এতিমখানা, ফ্রি চিকিৎসা ও হাওর জনপদের জিকিরের মারকায।",
            "en": "A century-and-a-half sanctuary of Shariah, Ma’rifah and service — Kamil madrasah, orphanage, free medical care and the zikr heart of the haor.",
        },
        "ctas": [
            {"label": {"bn": "দান করুন", "en": "Donate Now"}, "href": "/donate", "primary": True},
            {"label": {"bn": "মাহফিল ও বুকিং", "en": "Mahfil & Booking"}, "href": "/mahfil"},
            {"label": {"bn": "ইসলামী টুলস", "en": "Islamic Tools"}, "href": "/tools"},
        ],
        "stats": [
            {"value": 151, "suffix": "+", "label": {"bn": "বছরের পরম্পরা", "en": "Years of Legacy"}},
            {"value": 620, "label": {"bn": "তালিবে ইলম", "en": "Students"}},
            {"value": 180, "label": {"bn": "আবাসিক এতিম", "en": "Resident Orphans"}},
            {"value": 24500, "suffix": "+", "label": {"bn": "বার্ষিক সেবাগ্রহীতা", "en": "Served Yearly"}},
        ],
        "routine": {
            "title": {"bn": "দৈনিক মজলিস রুটিন", "en": "Daily Majlis Routine"},
            "note": {"bn": "খানকাহ শরীফ • সকলের জন্য উন্মুক্ত", "en": "Khanqah Sharif • open to all"},
            "items": [
                {
                    "time": "05:10",
                    "name": {"bn": "ফজর জিকির", "en": "Fajr Zikr"},
                    "desc": {"bn": "জাহরি জিকির ও দুআ", "en": "Vocal zikr & dua"},
                },
                {
                    "time": "06:45",
                    "name": {"bn": "ইশরাক চিশতিয়া", "en": "Ishraq Chishtia"},
                    "desc": {"bn": "ইশরাক ও চিশতিয়া খতম", "en": "Ishraq & Chishtia litany"},
                },
                {
                    "time": "16:30",
                    "name": {"bn": "খতমে খাজায়েগান", "en": "Khwajegan Khatm"},
                    "desc": {"bn": "খাজায়েগান হালকা", "en": "Khwajegan circle"},
                    "timeLabel": {"bn": "আসর বাদ ৪:৩০", "en": "4:30 PM"},
                },
                {
                    "time": "17:40",
                    "name": {"bn": "মাগরিব হালকা", "en": "Maghrib Halqa"},
                    "desc": {"bn": "তাফসির ও মালফুজাত", "en": "Tafsir & Malfuzat"},
                },
                {
                    "time": "20:15",
                    "name": {"bn": "ইশা মুরাকাবা", "en": "Isha Muraqaba"},
                    "desc": {"bn": "মুরাকাবা ও মোনাজাত", "en": "Meditation & munajat"},
                },
            ],
        },
        "quotes": [
            {
                "text": {
                    "bn": "জিকিরুল্লাহ হৃদয়ের খোরাক; যে হৃদয় জিকির থেকে দূরে, সে হৃদয় প্রকৃত শান্তি থেকে দূরে।",
                    "en": "The remembrance of Allah is nourishment for the heart; a heart far from zikr is far from true peace.",
                },
                "author": {
                    "bn": "হযরত শাহ সূফী সৈয়দ আবদুস সাত্তার (রহ.)",
                    "en": "Hazrat Shah Sufi Syed Abdus Sattar (RA)",
                },
            },
            {
                "text": {
                    "bn": "খলকের সেবা করো — খালেকের নৈকট্য লাভ করবে।",
                    "en": "Serve the creation — you will attain nearness to the Creator.",
                },
                "author": {
                    "bn": "হযরত শাহ সূফী সৈয়দ আবুল খায়ের (রহ.)",
                    "en": "Hazrat Shah Sufi Syed Abul Khayer (RA)",
                },
            },
            {
                "text": {
                    "bn": "ইলম ছাড়া আমল অন্ধ, আর আমল ছাড়া ইলম পঙ্গু।",
                    "en": "Deeds without knowledge are blind; knowledge without deeds are crippled.",
                },
                "author": {
                    "bn": "হযরত শাহ সূফী সৈয়দ নাছিরুল হক (রহ.)",
                    "en": "Hazrat Shah Sufi Syed Nasirul Haq (RA)",
                },
            },
            {
                "text": {
                    "bn": "এতিমের মাথায় যে হাত স্নেহে বোলে, সেই হাতের ছায়া আরশ পর্যন্ত পৌঁছায়।",
                    "en": "The hand that gently strokes an orphan’s head casts its shade up to the Arsh.",
                },
                "author": {"bn": "মালফুজাতে ফান্দাউকী", "en": "Malfuzat-e-Fandauki"},
            },
            {
                "text": {
                    "bn": "মেহমান আল্লাহর রহমতের দূত; মুসাফিরখানায় তাদের খেদমতই আমাদের ইবাদত।",
                    "en": "A guest is an envoy of Allah’s mercy; serving them in the musafirkhana is our worship.",
                },
                "author": {
                    "bn": "হযরত মাওলানা মুফতি শাহ সূফী সৈয়দ সালেহ আহমাদ মামুন (মা.জি.আ.)",
                    "en": "Hazrat Mufti Shah Sufi Syed Saleh Ahmad Mamun (MJ)",
                },
            },
        ],
    },
    # ------------------------------------------------------------------
    # Home intro paragraph (below-hero about strip)
    # ------------------------------------------------------------------
    "home_intro": {
        "bn": "ব্রাহ্মণবাড়িয়ার নাসিরনগর উপজেলার ফান্দাউক গ্রামে অবস্থিত এই দরবার দীনি শিক্ষা, যিকির ও মানবসেবার এক কেন্দ্র।",
        "en": "Located in Fandauk village of Nasirnagar upazila, Brahmanbaria, this Darbar is a centre of religious education, zikir and service to humanity.",
    },
    # ------------------------------------------------------------------
    # Section headings + institutions strip stats
    # ------------------------------------------------------------------
    "section_headings": {
        "institutions": {
            "heading": {"bn": "প্রতিষ্ঠান ও সমাজকল্যাণ", "en": "Institutions & Welfare"},
            "stripStats": [
                {"value": 620, "suffix": "+", "label": {"bn": "তালিবে ইলম", "en": "Students"}},
                {"value": 180, "label": {"bn": "আবাসিক এতিম", "en": "Resident Orphans"}},
                {"value": 24500, "suffix": "+", "label": {"bn": "বার্ষিক রোগী সেবা", "en": "Patients / Year"}},
                {"value": 32000, "suffix": "+", "label": {"bn": "বার্ষিক মেহমান", "en": "Guests / Year"}},
            ],
        },
        "activities": {
            "heading": {"bn": "কার্যক্রম ও ইসলাহী সফর", "en": "Activities & Islahi Safar"}
        },
        "gallery": {
            "heading": {"bn": "গ্যালারি, বয়ান ও প্রকাশনা", "en": "Gallery, Bayan & Publications"}
        },
        "notices": {"heading": {"bn": "নোটিশ ও সংবাদ", "en": "Notices & News"}},
        "tools": {"heading": {"bn": "ইসলামী টুলস", "en": "Islamic Tools"}},
    },
    # ------------------------------------------------------------------
    # Donate section: fund cards (goals are editorial; raised comes from
    # public-totals only). Single shurjoPay gateway — no method chips.
    # ------------------------------------------------------------------
    "donate_section": {
        "heading": {"bn": "দান করুন — সদকায়ে জারিয়া", "en": "Donate — Sadaqah Jariyah"},
        "funds": [
            {
                "purpose": "orphanage",
                "fundCode": "orphanage",
                "name": {"bn": "এতিমখানা ও লিল্লাহ বোর্ডিং", "en": "Yatimkhana & Lillah Boarding"},
                "desc": {
                    "bn": "১৮০ এতিম শিশুর আশ্রয়, খাবার, শিক্ষা ও চিকিৎসা।",
                    "en": "Shelter, meals, education & care for 180 orphan children.",
                },
                "goal": 1200000,
                "art": "heart",
            },
            {
                "purpose": "alia",
                "fundCode": "alia",
                "name": {"bn": "কামিল মাদরাসা তহবিল", "en": "Kamil Madrasah Fund"},
                "desc": {
                    "bn": "৬২০ তালিবে ইলমের বেতন, কিতাব ও শিক্ষক সম্মানী।",
                    "en": "Tuition, books & teacher honoraria for 620 students.",
                },
                "goal": 1000000,
                "art": "book",
            },
            {
                "purpose": "general",
                "fundCode": "general",
                "name": {"bn": "ফ্রি মেডিকেল ও হাওর ত্রাণ", "en": "Medical & Haor Relief"},
                "desc": {
                    "bn": "বিনামূল্যে চিকিৎসা, ঔষধ ও বন্যার্তদের ত্রাণ সহায়তা।",
                    "en": "Free treatment, medicine & flood relief for haor communities.",
                },
                "goal": 750000,
                "art": "med",
            },
            {
                "purpose": "mahfil",
                "fundCode": "mahfil",
                "name": {"bn": "মাহফিল ও মুসাফিরখানা", "en": "Mahfil & Musafirkhana"},
                "desc": {
                    "bn": "মেহমানদারি, লঙ্গরখানা ও মাহফিলের আয়োজন খরচ।",
                    "en": "Guest hospitality, langar & mahfil arrangements.",
                },
                "goal": 900000,
                "art": "users",
            },
        ],
        "methods": [
            {
                "id": "shurjoPay",
                "dot": "#1F6B4A",
                "acct": "via shurjoPay checkout",
                "label": {
                    "bn": "মোবাইল ব্যাংকিং ও কার্ড — shurjoPay গেটওয়ে",
                    "en": "Mobile banking & card — via shurjoPay gateway",
                },
            }
        ],
    },
    # ------------------------------------------------------------------
    # Membership section
    # ------------------------------------------------------------------
    "membership_section": {
        "heading": {"bn": "সদস্যপদ — খেদমতের অংশীদার", "en": "Membership — Partners in Seva"},
        "intro": {
            "bn": "ফান্দাউক দরবার শরীফ দেড় শতাব্দী ধরে কুরআন-সুন্নাহর আলো, তাজকিয়ায়ে নফস ও খেদমতে খলকের মশাল জ্বালিয়ে রেখেছে। এই খেদমতের অংশীদার হতে অর্থ নয় — আপনার সময়, শ্রম ও আন্তরিক হাজিরাই যথেষ্ট। নাম নিবন্ধন করলেই আপনি খাদেম হিসেবে দৈনিক জিকির হালকা, মাসিক খতমে খাজায়েগান, বার্ষিক মাহফিল ও সমাজসেবা কার্যক্রমে শামিল হতে পারবেন।",
            "en": "For a century and a half Fandauk Darbar Sharif has kept alight the lamp of Quran-Sunnah, tazkiya and service to creation. Partnering in this service takes no money — your time, labour and sincere presence are enough. Register your name to join the khadim fraternity in the daily zikr halqa, the monthly Khwajegan khatm, the annual mahfil and welfare service.",
        },
        "duties": [
            {
                "bn": "সাপ্তাহিক জিকির হালকা ও মাসিক খতমে খাজায়েগানে নিয়মিত উপস্থিতি",
                "en": "Regular presence in the weekly zikr halqa and monthly Khwajegan khatm",
            },
            {
                "bn": "এতিমখানা ও কামিল মাদরাসার শিক্ষার্থীদের খেদমতে সহায়তা",
                "en": "Assisting the orphans and Kamil madrasah students in service",
            },
            {
                "bn": "মাহফিল ও মুসাফিরখানায় মেহমানদারি ও লঙ্গর খেদমতে অংশগ্রহণ",
                "en": "Hospitality and langar service at the mahfil and musafirkhana",
            },
            {
                "bn": "হাওর মেডিকেল ক্যাম্প ও ত্রাণ কার্যক্রমে স্বেচ্ছাসেবা",
                "en": "Volunteering in haor medical camps and relief work",
            },
            {
                "bn": "মাসিক মালফুজাত ডাইজেস্ট ও বার্ষিক প্রতিবেদন গ্রহণ",
                "en": "Receiving the monthly Malfuzat digest and the annual report",
            },
        ],
        "quotes": [
            {
                "text": {
                    "bn": "খলকের সেবা করো — খালেকের নৈকট্য লাভ করবে।",
                    "en": "Serve the creation — you will attain nearness to the Creator.",
                },
                "author": {
                    "bn": "হযরত শাহ সূফী সৈয়দ আবুল খায়ের (রহ.)",
                    "en": "Hazrat Shah Sufi Syed Abul Khayer (RA)",
                },
            },
            {
                "text": {
                    "bn": "এতিমের মাথায় যে হাত স্নেহে বোলে, সেই হাতের ছায়া আরশ পর্যন্ত পৌঁছায়।",
                    "en": "The hand that gently strokes an orphan’s head casts its shade up to the Arsh.",
                },
                "author": {"bn": "মালফুজাতে ফান্দাউকী", "en": "Malfuzat-e-Fandauki"},
            },
        ],
        "chips": [
            {"bn": "এতিম লিল্লাহ বোর্ডিং", "en": "Orphan Lillah Boarding"},
            {"bn": "কামিল মাদরাসা", "en": "Kamil Madrasah"},
            {"bn": "হাওর ত্রাণ ও চিকিৎসা", "en": "Haor Relief & Medicine"},
            {"bn": "মুসাফিরখানা", "en": "Musafirkhana"},
        ],
        "freeNote": {
            "bn": "সদস্যপদ সম্পূর্ণ বিনামূল্যে — কোনো ফি বা মাসিক কিস্তি নেই। আবেদন যাচাই ও অনুমোদনের পর সদস্য আইডি কার্ড দেওয়া হয়।",
            "en": "Membership is completely free — no fee and no monthly instalment. Your member ID card is issued after your application is reviewed and approved.",
        },
    },
    # ------------------------------------------------------------------
    # Visitor guide (road/rail/etiquette lists)
    # ------------------------------------------------------------------
    "contact_section": {
        "heading": {"bn": "জিয়ারত গাইড ও যোগাযোগ", "en": "Visitor Guide & Contact"},
        "road": [
            {
                "bn": "ঢাকা → বায়েজিদ/সায়েদাবাদ থেকে বাস → ভৈরব বাজার (২.৫ ঘণ্টা)",
                "en": "Dhaka → Bayezid/Sayedabad bus → Bhairab Bazar (2.5 hrs)",
            },
            {
                "bn": "ভৈরব → ব্রাহ্মণবাড়িয়া সদর (৩০ মি.) → নাসিরনগর (১ ঘণ্টা)",
                "en": "Bhairab → Brahmanbaria Sadar (30 min) → Nasirnagar (1 hr)",
            },
            {
                "bn": "নাসিরনগর বাজার → সিএনজি/অটোতে ফান্দাউক (৯ কিমি, ২০ মি.)",
                "en": "Nasirnagar Bazar → CNG/auto to Fandauk (9 km, 20 min)",
            },
        ],
        "rail": [
            {
                "bn": "ঢাকা কমলাপুর → আখাউড়া জংশন (আন্তঃনগর, ~২ ঘণ্টা)",
                "en": "Dhaka Kamalapur → Akhaura Jn (intercity, ~2 hrs)",
            },
            {
                "bn": "আখাউড়া → ব্রাহ্মণবাড়িয়া সদর (১৫ মি.) → বাসে নাসিরনগর",
                "en": "Akhaura → Brahmanbaria Sadar (15 min) → bus to Nasirnagar",
            },
            {
                "bn": "মাহফিলের দিনে আখাউড়া থেকে বিশেষ শাটল সার্ভিস চলে",
                "en": "Special shuttle runs from Akhaura on Mahfil day",
            },
        ],
        "etiquette": [
            {
                "bn": "অজুসহ পবিত্র অবস্থায় প্রবেশ করুন; তোরণে দুআ পড়ুন",
                "en": "Enter in wudu; recite the entry dua at the gate",
            },
            {
                "bn": "মাজারে সালাম পেশ করে কিবলামুখী হয়ে দুআ করুন",
                "en": "Offer salam at the mazar, then face qibla for dua",
            },
            {
                "bn": "জিকির হালকায় মোবাইল সাইলেন্ট রাখুন",
                "en": "Silence phones during zikr circles",
            },
            {
                "bn": "নারী-পুরুষ পৃথক ব্লক ও কাতার মেনে চলুন",
                "en": "Observe separate blocks and rows",
            },
            {
                "bn": "লঙ্গরে অপচয় করবেন না; আগে মেহমানদের সুযোগ দিন",
                "en": "Avoid waste at langar; let guests go first",
            },
            {
                "bn": "অসুস্থ ও বয়স্কদের আসনে অগ্রাধিকার দিন",
                "en": "Give seating priority to the elderly and unwell",
            },
        ],
    },
    # ------------------------------------------------------------------
    # Contact info: real address; phones/email stay empty until the
    # Darbar confirms them (unconfirmed values are never shipped).
    # ------------------------------------------------------------------
    "contact_info": {
        "address": {"bn": "ফান্দাউক, নাসিরনগর, ব্রাহ্মণবাড়িয়া", "en": "Fandauk, Nasirnagar, Brahmanbaria"},
        "phones": [],
        "phonesNeedVerification": False,
        "email": {"bn": "", "en": ""},
        "officeHours": {
            "bn": "অফিস: সকাল ৯টা – বাদ আছর • মুসাফিরখানা ২৪ ঘণ্টা",
            "en": "Office: 9 AM – after Asr • Musafirkhana 24h",
        },
        "officeHoursNeedVerification": True,
        "mapQuery": "Fandauk, Nasirnagar, Brahmanbaria",
    },
    # ------------------------------------------------------------------
    # Gallery books & audio (synth presets render when no recording URL)
    # ------------------------------------------------------------------
    "gallery_media": {
        "booksTab": {"bn": "কিতাব ও প্রকাশনা", "en": "Books & Publications"},
        "audioTab": {"bn": "অডিও বয়ান ও জিকির", "en": "Audio Bayan & Zikr"},
        "books": [
            {
                "title": {"bn": "মালফুজাতে ফান্দাউকী", "en": "Malfuzat-e-Fandauki"},
                "author": {"bn": "সংকলন: খানকাহ প্রকাশনী", "en": "Compiled: Khanqah Press"},
                "year": "2019",
                "pages": 312,
                "excerpts": [
                    {
                        "bn": [
                            "হৃদয়ের দরজা খোলে জিকিরে। শাহ সাহেব (রহ.) বলতেন — মানুষ যখন বলে “আমি সময় পাই না”, তখন সে আসলে বলে “আমি হৃদয় দিই না”। সময় আল্লাহ দেন, হৃদয় বান্দা দেয়।",
                            "হাওরের জেলে যখন জাল ফেলে, সে বিসমিল্লাহ বলে। সেই বিসমিল্লাহই তার জালকে ইবাদতের জাল বানিয়ে দেয়। কাজকে ইবাদত বানানোর চাবি হলো নিয়ত, আর নিয়তকে তাজা রাখার চাবি হলো জিকির।",
                        ],
                        "en": [
                            "The door of the heart opens with zikr. Shah Sahib (RA) would say — when a man says “I have no time”, he truly says “I give no heart”. Time is Allah’s gift; the heart is the servant’s.",
                            "When the haor fisherman casts his net, he says Bismillah. That Bismillah turns his net into a net of worship. The key that turns work into worship is intention, and zikr keeps intention fresh.",
                        ],
                    },
                    {
                        "bn": [
                            "মুরাকাবা মানে চুপ থাকা নয়; মুরাকাবা মানে হৃদয়কে এক দিকে দাঁড় করানো। যেভাবে সূর্যমুখী সূর্যের দিকে দাঁড়ায়, তেমনি হৃদয় দাঁড়াবে তার রবের দিকে।",
                            "শিষ্য জিজ্ঞেস করল, “হুজুর, আল্লাহকে কাছে পাব কীভাবে?” তিনি বললেন, “যাকে কাছে পেতে চাও, তার কথা বেশি করে বলো। জিকির হলো সেই কথা।”",
                        ],
                        "en": [
                            "Muraqaba is not silence; it is standing the heart in one direction. As the sunflower stands toward the sun, the heart stands toward its Lord.",
                            "A disciple asked, “Huzur, how do I find Allah near?” He said, “Speak often of the One you seek. Zikr is that speech.”",
                        ],
                    },
                ],
            },
            {
                "title": {"bn": "তরীকায়ে চিশতিয়া ও আদাবে জিকির", "en": "The Chishtia Path & Etiquettes of Zikr"},
                "author": {
                    "bn": "হযরত মাওলানা মুফতি শাহ সূফী সৈয়দ সালেহ আহমাদ মামুন",
                    "en": "Hazrat Mufti Shah Sufi Syed Saleh Ahmad Mamun",
                },
                "year": "2021",
                "pages": 224,
                "excerpts": [
                    {
                        "bn": [
                            "চিশতিয়া তরীকার ভিত্তি চারটি: শরীয়তের পূর্ণ পাবন্দি, খলকের সঙ্গে কোমলতা, নফসের বিরুদ্ধে কঠোরতা এবং রিজিকের ব্যাপারে তাওয়াক্কুল।",
                            "জিকিরের আদব হলো — অজু, কিবলামুখী বসা, চোখ বন্ধ রাখা এবং জিহ্বাকে হৃদয়ের সঙ্গে এক করা। যে জিকিরে হৃদয় নেই, সে জিকির অভ্যাস; যে জিকিরে হৃদয় আছে, সে জিকির ইবাদত।",
                        ],
                        "en": [
                            "The Chishtia path rests on four pillars: full adherence to Shariah, gentleness with creation, firmness against the nafs, and reliance in provision.",
                            "The etiquette of zikr: wudu, facing qibla, closed eyes, and uniting tongue with heart. Zikr without the heart is habit; zikr with the heart is worship.",
                        ],
                    },
                    {
                        "bn": [
                            "খতমে খাজায়েগানের প্রতিটি ধাপ একটি শিক্ষা — ইস্তিগফার দিয়ে শুরু মানে নিজেকে ছোট করা; দরূদ দিয়ে মোড়ানো মানে রাসূল ﷺ-এর উসিলায় নিজেকে বড় আশা দেওয়া।",
                            "তরুণদের প্রতি উপদেশ: ফোনের স্ক্রিন যতবার আলোকিত করো, তার আগে একবার কালিমা দিয়ে হৃদয় আলোকিত করো।",
                        ],
                        "en": [
                            "Each stage of the Khwajegan khatm is a lesson — beginning with istighfar means shrinking the self; wrapping in darud means raising hope through the Messenger ﷺ.",
                            "Advice to the young: before you light your phone screen once, light your heart once with the kalima.",
                        ],
                    },
                ],
            },
            {
                "title": {"bn": "সিলসিলায়ে তাইয়্যিবা: ইতিহাস ও পরম্পরা", "en": "Silsila-e-Tayyibah: History & Chain"},
                "author": {"bn": "মাওলানা মুহাম্মদ ইউসুফ ফান্দাউকী", "en": "Maulana Muhammad Yusuf Fandauki"},
                "year": "2015",
                "pages": 186,
                "excerpts": [
                    {
                        "bn": [
                            "সিলসিলা মানে শিকল নয়, স্রোত। নবী করিম ﷺ থেকে সাহাবা, সাহাবা থেকে আউলিয়া, আউলিয়া থেকে মাশায়েখ — এই স্রোতের নামই সিলসিলায়ে তাইয়্যিবা।",
                            "ফান্দাউকের পরম্পরা চিশতিয়া-সাবেরিয়া ধারায় প্রবাহিত; এখানে জাহরি জিকিরের সঙ্গে মুরাকাবার সমন্বয় ঘটেছে হাওরের মাটির ভাষায়।",
                        ],
                        "en": [
                            "Silsila is not a chain but a current. From the Noble Prophet ﷺ to the Companions, to the awliya, to the mashayekh — this current is the Silsila-e-Tayyibah.",
                            "Fandauk’s lineage flows in the Chishtia-Sabiria stream, where vocal zikr and muraqaba meet in the language of haor soil.",
                        ],
                    },
                    {
                        "bn": [
                            "শাজরা মুখস্থ করা সুন্নত নয়, কিন্তু শাজরার হক আদায় করা ওয়াজিবের কাছাকাছি — অর্থাৎ যাঁদের নামে তুমি ফয়েজ পাও, তাঁদের আদব তুমি রক্ষা করো।",
                            "ইতিহাসের পাতায় ফান্দাউক কোনো রাজদরবার নয়; এটি খেজুরগাছতলার সেই মজলিস, যেখানে বসে জেলে-কৃষক-আলেম এক কাতারে জিকির করে।",
                        ],
                        "en": [
                            "Memorising the shajra is not sunnah, but honouring its right is near-obligatory — keep the etiquette of those through whom you receive fayz.",
                            "In history Fandauk is no royal court; it is the circle beneath the palm tree where fisherman, farmer and scholar recite in one row.",
                        ],
                    },
                ],
            },
            {
                "title": {"bn": "খেদমতে খলক: সমাজসেবার ফিকহ", "en": "Khidmat-e-Khalq: The Fiqh of Service"},
                "author": {"bn": "আল-মুজাহিদ ফাউন্ডেশন প্রকাশনী", "en": "Al-Mujahid Foundation Press"},
                "year": "2023",
                "pages": 158,
                "excerpts": [
                    {
                        "bn": [
                            "সেবা ইবাদতের বোন। নামাজ মানুষকে আল্লাহর দিকে টানে, সেবা মানুষকে আল্লাহর সৃষ্টির দিকে টানে — দুই টানেই দ্বীন পূর্ণ হয়।",
                            "এতিমের খাবারের হিসাব রাখো যেভাবে নামাজের রাকাত রাখো। ফাউন্ডেশনের প্রতিটি টাকা আমানত, আর আমানতের হিসাব আরশের নিচেও লেখা হয়।",
                        ],
                        "en": [
                            "Service is the sister of worship. Prayer pulls a man toward Allah; service pulls him toward Allah’s creation — both pulls complete the deen.",
                            "Keep the account of an orphan’s meal as you keep the count of prayer rak’ahs. Every taka of the foundation is a trust, recorded even beneath the Arsh.",
                        ],
                    },
                    {
                        "bn": [
                            "হাওরের বন্যা যখন ঘর ডুবায়, তখন নৌকা নিয়ে পৌঁছানো শুধু ত্রাণ নয় — সেটি ঈমানের সাক্ষ্য যে মুমিন মুমিনের পাশে দাঁড়ায়।",
                            "সেবার সর্বোচ্চ আদব: যাকে সেবা করো, তার কাছে নিজেকে বড় না ভাবা; বরং ভাবো — সে তোমাকে কবুলিয়তের সুযোগ দিয়েছে।",
                        ],
                        "en": [
                            "When the haor flood drowns a home, arriving by boat is not merely relief — it is a testimony of faith that a believer stands by a believer.",
                            "The highest etiquette of service: never feel greater than the one you serve; rather feel he has given you a chance to be accepted.",
                        ],
                    },
                ],
            },
        ],
        "tracks": [
            {
                "title": {"bn": "জিকিরে খফি — মুরাকাবা ড্রোন", "en": "Zikr-e-Khafi — Muraqaba Drone"},
                "desc": {"bn": "গভীর ৫৫Hz ভিত্তি, ধীর শ্বাস-তাল — মুরাকাবার জন্য।", "en": "Deep 55Hz base with slow breath pulse — for muraqaba."},
                "synth": "muraqaba",
            },
            {
                "title": {"bn": "খাজায়েগান ছন্দ — “হু” পালস", "en": "Khwajegan Rhythm — “Hu” Pulse"},
                "desc": {"bn": "হৃদয়ের তালে জাহরি জিকিরের সিন্থ ছন্দ।", "en": "A synth pulse of vocal zikr at the heart’s rhythm."},
                "synth": "khwajegan",
            },
            {
                "title": {"bn": "নূর প্যাড — সেহরির প্রশান্তি", "en": "Noor Pad — Sehri Serenity"},
                "desc": {"bn": "উষ্ণ ত্রিভুজ-তরঙ্গ কর্ড, ভোরের আগের প্রশান্তি।", "en": "Warm triangle chord — the calm before dawn."},
                "synth": "noor",
            },
        ],
    },
    # ------------------------------------------------------------------
    # Lineage (silsila) section
    # ------------------------------------------------------------------
    "lineage_content": {
        "heading": {"bn": "সিলসিলা ও মাশায়েখ", "en": "Lineage & Mashayekh"},
        "calligraphy": "وَالسَّابِقُونَ السَّابِقُونَ",
        "intro": {
            "bn": "১৮৭৫ সালে হযরত শাহ সূফী সৈয়দ আবদুস সাত্তার (রহ.)-এর হাতে প্রতিষ্ঠিত ফান্দাউক দরবার শরীফ দেড় শতাব্দী ধরে তিতাস-মেঘনার হাওর জনপদে কুরআন-সুন্নাহর আলো, তাজকিয়ায়ে নফস ও খেদমতে খলকের মশাল জ্বালিয়ে রেখেছে। প্রতিদিন পাঁচ ওয়াক্তের জিকির হালকা, মাসিক খতমে খাজায়েগান এবং বার্ষিক ইছালে ছওয়াব মাহফিলে লক্ষাধিক হৃদয় সিক্ত হয়।",
            "en": "Founded in 1875 by Hazrat Shah Sufi Syed Abdus Sattar (RA), Fandauk Darbar Sharif has kept the lamp of Quran-Sunnah, tazkiya and service burning across the Titas-Meghna haor for 150 years. Daily zikr circles, the monthly Khwajegan khatm and the annual Isal-e-Sawab Mahfil moisten a hundred thousand hearts.",
        },
        "stats": [
            {"value": 4, "label": {"bn": "প্রজন্মের পরম্পরা", "en": "Generations"}},
            {"value": 12, "suffix": "+", "label": {"bn": "শাখা খানকাহ", "en": "Branch Khanqahs"}},
        ],
        "shajrah": {
            "button": {"bn": "পূর্ণ শাজরায়ে তাইয়্যিবা দেখুন", "en": "View Full Shajrah-e-Tayyibah"},
            "title": {"bn": "শাজরায়ে তাইয়্যিবা", "en": "Shajrah-e-Tayyibah"},
            "subtitle": {
                "bn": "সিলসিলায়ে আলিয়া ফান্দাউকিয়ার আধ্যাত্মিক পরম্পরা",
                "en": "Sacred spiritual chain of the Fandaukia Alia order",
            },
            "chain": [
                {
                    "bn": "সায়্যিদুল মুরসালীন হযরত মুহাম্মদ মুস্তফা ﷺ",
                    "en": "Sayyidul Mursalin Hazrat Muhammad Mustafa ﷺ",
                },
                {
                    "bn": "আমীরুল মু’মিনীন হযরত আলী ইবনে আবী তালিব (রা.) ও হযরত আবু বকর সিদ্দীক (রা.)",
                    "en": "Amirul Mu’minin Hazrat Ali ibn Abi Talib (RA) & Hazrat Abu Bakr Siddiq (RA)",
                },
                {
                    "bn": "সুলতানুল আউলিয়া হযরত শায়খ আবদুল কাদির জিলানী (রহ.) • খাজা মুঈনুদ্দীন চিশতী (রহ.) • ইমামে রব্বানী মুজাদ্দিদে আলফে সানী (রহ.)",
                    "en": "Sultanul Awliya Shaykh Abdul Qadir Jilani (RA) • Khwaja Moinuddin Chishti (RA) • Imam Rabbani Mujaddid Alf Thani (RA)",
                },
                {
                    "bn": "কুতুবুল আউয়াল হযরত মাওলানা শাহ সূফী সৈয়দ আবদুস সাত্তার (রহ.) — প্রতিষ্ঠাতা, ফান্দাউক দরবার শরীফ",
                    "en": "Qutubul Awwal Hazrat Maulana Shah Sufi Syed Abdus Sattar (RA) — Founder, Fandauk Darbar Sharif",
                },
                {
                    "bn": "হযরত মাওলানা শাহ সূফী সৈয়দ আবুল খায়ের (রহ.) ও হযরত মাওলানা শাহ সূফী সৈয়দ নাছিরুল হক (রহ.)",
                    "en": "Hazrat Maulana Shah Sufi Syed Abul Khayer (RA) & Hazrat Maulana Shah Sufi Syed Nasirul Haq (RA)",
                },
                {
                    "bn": "বর্তমান পীর সাহেব কেবলা হযরত মাওলানা মুফতি শাহ সূফী সৈয়দ সালেহ আহমাদ মামুন আল-হোসাইনী (মা.জি.আ.)",
                    "en": "Current Pir Sahib Qibla Hazrat Maulana Mufti Shah Sufi Syed Saleh Ahmad Mamun Al-Hosaini (MJ)",
                },
            ],
            "footnote": {
                "bn": "“সিলসিলা হলো নূরের সেই স্রোত, যা হৃদয় থেকে হৃদয়ে প্রবাহিত হয়।”",
                "en": "“The silsila is that current of light which flows from heart to heart.”",
            },
        },
    },
    # ------------------------------------------------------------------
    # Mahfil section copy
    # ------------------------------------------------------------------
    "mahfil_section": {
        "heading": {"bn": "মাহফিল ক্যালেন্ডার ও বুকিং", "en": "Mahfil Calendar & Booking"},
        "nextChip": {"bn": "পরবর্তী বড় আয়োজন", "en": "Next Major Gathering"},
        "passButton": {"bn": "ডিজিটাল মেহমান পাস", "en": "Digital Guest Pass"},
        "bookButton": {"bn": "মজলিস বুকিং রিকোয়েস্ট", "en": "Majlis Booking Request"},
        "cardPassButton": {"bn": "মেহমান পাস", "en": "Guest Pass"},
        "cardBookButton": {"bn": "বুকিং", "en": "Book"},
    },
    # ------------------------------------------------------------------
    # History section heading (entries are typed HistoryEntry rows)
    # ------------------------------------------------------------------
    "history_section": {
        "heading": {"bn": "ইতিহাস ও ঐতিহ্য", "en": "History & Heritage"}
    },
}
