import { AUDIO_TRACKS, BOOKS, QUOTES, ROUTINE } from '@/lib/template-data';
import type {
  AboutContent,
  ContactInfo,
  ContactSectionContent,
  GalleryMediaContent,
  HeroContent,
  HistoryEntry,
  HistorySectionContent,
  LineageContent,
  MahfilSectionContent,
  MembershipSectionContent,
  Notice,
  SectionHeadingsContent,
} from './types';
import type { DonateSectionContent } from '@/features/donations/types';

/**
 * Sample data (UI phase) behind the content repository seam.
 * Phase 3 replaces these bodies with API fetches — pages import the
 * repository, never this file. Unconfirmed facts are flagged `verify`
 * in data and rendered with VerifyTag (final plan §0/§5).
 */

const sampleNotices: Notice[] = [
  {
    id: 'sample-notice-1',
    slug: 'annual-mahfil-preparation-meeting',
    category: 'meeting',
    pinned: true,
    dateLabel: { bn: '১২ ডিসেম্বর ২০২৬', en: '12 December 2026' },
    title: {
      bn: 'বার্ষিক মাহফিলের প্রস্তুতি সভা',
      en: 'Preparation meeting for the annual mahfil',
    },
    body: {
      bn: 'আগামী সভায় সকল কমিটির সদস্যদের উপস্থিত থাকার জন্য অনুরোধ করা হলো। সভায় মাহফিলের সার্বিক প্রস্তুতি, স্লট বিন্যাস ও দায়িত্ব বণ্টন নিয়ে আলোচনা হবে।',
      en: 'All committee members are requested to attend the upcoming meeting. The overall preparation of the mahfil, slot arrangement and division of responsibilities will be discussed.',
    },
  },
  {
    id: 'sample-notice-2',
    slug: 'madrasa-admissions-open',
    category: 'madrasa',
    institutionSlug: 'hafizi-madrasa',
    attachments: [
      {
        label: {
          bn: 'ভর্তির বিজ্ঞপ্তি (PDF)',
          en: 'Admission notice (PDF)',
        },
        href: '#',
      },
    ],
    dateLabel: { bn: '৮ ডিসেম্বর ২০২৬', en: '8 December 2026' },
    title: {
      bn: 'মাদ্রাসায় ভর্তি চলছে',
      en: 'Admissions open at the madrasa',
    },
    body: {
      bn: 'হাফিজী ও আলিয়া বিভাগে নতুন শিক্ষাবর্ষের ভর্তি শুরু হয়েছে। বিস্তারিত তথ্যের জন্য মাদ্রাসা অফিসে যোগাযোগ করুন।',
      en: 'Admissions for the new session have begun in the Hifzi and Alia sections. Please contact the madrasa office for details.',
    },
  },
  {
    id: 'sample-notice-3',
    slug: 'village-meeting-schedule',
    category: 'meeting',
    dateLabel: { bn: '২ ডিসেম্বর ২০২৬', en: '2 December 2026' },
    title: {
      bn: 'গ্রামভিত্তিক সভার সময়সূচি প্রকাশ',
      en: 'Village meeting schedule published',
    },
    body: {
      bn: 'এই মাসের গ্রামভিত্তিক সভার তালিকা কার্যক্রম পৃষ্ঠায় দেওয়া হয়েছে। সংশ্লিষ্ট গ্রামের দায়িত্বশীলদের নির্দিষ্ট তারিখে উপস্থিত থাকার অনুরোধ করা হলো।',
      en: 'This month’s village meeting list is available on the activities page. Responsible persons of each village are requested to attend on their scheduled dates.',
    },
  },
  {
    id: 'sample-notice-4',
    slug: 'monthly-mahfil-december-date',
    category: 'mahfil',
    dateLabel: { bn: '২৮ নভেম্বর ২০২৬', en: '28 November 2026' },
    title: {
      bn: 'ডিসেম্বর মাসের মাহফিলের তারিখ ঘোষণা',
      en: 'December mahfil date announced',
    },
    body: {
      bn: 'এই মাসের মাসিক মাহফিল ১৯ ডিসেম্বর, শুক্রবার বিকেল ৩টায় দরবার শরীফ প্রাঙ্গণে অনুষ্ঠিত হবে। খালি স্লটের জন্য মাহফিল ক্যালেন্ডার থেকে বুকিংয়ের অনুরোধ পাঠান।',
      en: 'This month’s monthly mahfil will be held on Friday 19 December at 3 PM at the Darbar premises. To request an open slot, use the mahfil calendar.',
    },
  },
  {
    id: 'sample-notice-5',
    slug: 'alia-madrasa-annual-program',
    category: 'madrasa',
    institutionSlug: 'alia-madrasa',
    dateLabel: { bn: '২০ নভেম্বর ২০২৬', en: '20 November 2026' },
    title: {
      bn: 'আলিয়া মাদ্রাসার বার্ষিক অনুষ্ঠান',
      en: 'Alia Madrasa annual program',
    },
    body: {
      bn: 'আলিয়া মাদ্রাসার বার্ষিক অনুষ্ঠানের প্রস্তুতি চলছে। অভিভাবক ও শুভানুধ্যায়ীদের উপস্থিতি কামনা করা হয়। [তারিখ যাচাই প্রয়োজন]',
      en: 'Preparations for the Alia Madrasa annual program are under way. Guardians and well-wishers are cordially invited. [Date to be verified]',
    },
  },
  {
    id: 'sample-notice-6',
    slug: 'winter-donation-information',
    category: 'general',
    dateLabel: { bn: '১৫ নভেম্বর ২০২৬', en: '15 November 2026' },
    title: {
      bn: 'শীতকালীন সহায়তা সম্পর্কিত তথ্য',
      en: 'Winter assistance information',
    },
    body: {
      bn: 'শীতকালীন সহায়তা কার্যক্রম সম্পর্কিত তথ্যের জন্য দরবারের অফিসে যোগাযোগ করুন। দান করতে দান পৃষ্ঠা ব্যবহার করুন।',
      en: 'For information about winter assistance activities, please contact the Darbar office. To donate, use the donation page.',
    },
  },
  {
    id: 'sample-notice-7',
    slug: 'committee-review-meeting',
    category: 'meeting',
    dateLabel: { bn: '৮ নভেম্বর ২০২৬', en: '8 November 2026' },
    title: {
      bn: 'কমিটি পর্যালোচনা সভা অনুষ্ঠিত',
      en: 'Committee review meeting held',
    },
    body: {
      bn: 'সাম্প্রতিক কমিটি পর্যালোচনা সভায় সাংগঠনিক কার্যক্রমের অগ্রগতি পর্যালোচনা করা হয়েছে।',
      en: 'Progress of organisational activities was reviewed at the recent committee review meeting.',
    },
  },
  {
    id: 'sample-notice-8',
    slug: 'annual-isale-sawab-announcement',
    category: 'mahfil',
    dateLabel: { bn: '১ নভেম্বর ২০২৬', en: '1 November 2026' },
    title: {
      bn: 'বার্ষিক ইসালে সাওয়াব মাহফিলের প্রস্তুতি',
      en: 'Annual Isale Sawab mahfil preparations begin',
    },
    body: {
      bn: 'ফাল্গুন মাসের শেষ শুক্রবার ও শনিবার বার্ষিক ইসালে সাওয়াব মাহফিলের প্রস্তুতি কার্যক্রম শুরু হয়েছে। স্লট বুকিং সংক্রান্ত তথ্য মাহফিল ক্যালেন্ডারে দেওয়া হবে। [তারিখ যাচাই প্রয়োজন]',
      en: 'Preparations have begun for the annual Isale Sawab mahfil on the last Friday and Saturday of Falgun. Slot booking information will be posted on the mahfil calendar. [Dates to be verified]',
    },
  },
  {
    id: 'sample-notice-9',
    slug: 'general-donation-receipt-info',
    category: 'general',
    dateLabel: { bn: '২৫ অক্টোবর ২০২৬', en: '25 October 2026' },
    title: {
      bn: 'দানের রসিদ সংক্রান্ত তথ্য',
      en: 'Information about donation receipts',
    },
    body: {
      bn: 'অনলাইনে যাচাইকৃত প্রতিটি দানের জন্য রসিদ প্রদান করা হয়। দাতা লগইন করে নিজের রসিদ দেখতে ও প্রিন্ট করতে পারবেন।',
      en: 'A receipt is issued for every verified online donation. Donors can view and print their receipts after logging in.',
    },
  },
  {
    id: 'sample-notice-10',
    slug: 'village-meeting-schedule-january',
    category: 'meeting',
    dateLabel: { bn: '১৮ অক্টোবর ২০২৬', en: '18 October 2026' },
    title: {
      bn: 'জানুয়ারি মাসের গ্রামভিত্তিক সভার সূচি',
      en: 'January village meeting schedule',
    },
    body: {
      bn: 'জানুয়ারি মাসের গ্রামভিত্তিক সভার সূচি কার্যক্রম পৃষ্ঠায় প্রকাশ করা হবে। সংশ্লিষ্ট গ্রাম কমিটিকে উপস্থিত থাকার অনুরোধ করা হলো।',
      en: 'The January village meeting schedule will be published on the activities page. Village committees are requested to attend on their dates.',
    },
  },
];

export async function getAllNotices(): Promise<Notice[]> {
  return [...sampleNotices].sort(
    (a, b) => Number(b.pinned ?? false) - Number(a.pinned ?? false),
  );
}

export async function getLatestNotices(limit = 3): Promise<Notice[]> {
  return (await getAllNotices()).slice(0, limit);
}

export async function getNoticesByInstitution(
  slug: string,
): Promise<Notice[]> {
  return (await getAllNotices()).filter((n) => n.institutionSlug === slug);
}

export async function getNoticeBySlug(
  slug: string,
): Promise<Notice | null> {
  return (await getAllNotices()).find((n) => n.slug === slug) ?? null;
}

/** Home introduction paragraph (final plan §5.1.4). */
export async function getHomeIntro(): Promise<Record<'bn' | 'en', string>> {
  return {
    bn: 'ব্রাহ্মণবাড়িয়ার নাসিরনগর উপজেলার ফান্দাউক গ্রামে অবস্থিত এই দরবার দীনি শিক্ষা, যিকির ও মানবসেবার এক কেন্দ্র।',
    en: 'Located in Fandauk village of Nasirnagar upazila, Brahmanbaria, this Darbar is a centre of religious education, zikir and service to humanity.',
  };
}

/** Home hero document — mock mirror of the API `hero_content` setting
 *  (same copy the template hero rendered from literals/constants). */
export async function getHeroContent(): Promise<HeroContent> {
  const toHHMM = (t: number) =>
    `${String(Math.floor(t)).padStart(2, '0')}:${String(Math.round((t % 1) * 60)).padStart(2, '0')}`;
  return {
    badges: {
      location: {
        bn: 'নাসিরনগর • ব্রাহ্মণবাড়িয়া • বাংলাদেশ',
        en: 'Nasirnagar • Brahmanbaria • Bangladesh',
      },
      established: { bn: 'প্রতিষ্ঠা ১৮৭৫', en: 'Est. 1875' },
    },
    title: { bn: 'ফান্দাউক', en: 'Fandauk' },
    titleAccent: { bn: 'দরবার শরীফ', en: 'Darbar Sharif' },
    subtitle: {
      bn: 'শরীয়ত, মারেফত ও মানবতার সেবায় নিবেদিত দেড় শতাব্দীর আস্তানা — কামিল মাদরাসা, এতিমখানা, ফ্রি চিকিৎসা ও হাওর জনপদের জিকিরের মারকায।',
      en: 'A century-and-a-half sanctuary of Shariah, Ma’rifah and service — Kamil madrasah, orphanage, free medical care and the zikr heart of the haor.',
    },
    ctas: [
      {
        label: { bn: 'দান করুন', en: 'Donate Now' },
        href: '/donate',
        primary: true,
      },
      {
        label: { bn: 'মাহফিল ও বুকিং', en: 'Mahfil & Booking' },
        href: '/mahfil',
      },
      {
        label: { bn: 'ইসলামী টুলস', en: 'Islamic Tools' },
        href: '/tools',
      },
    ],
    stats: [
      {
        value: 151,
        suffix: '+',
        label: { bn: 'বছরের পরম্পরা', en: 'Years of Legacy' },
      },
      { value: 620, label: { bn: 'তালিবে ইলম', en: 'Students' } },
      { value: 180, label: { bn: 'আবাসিক এতিম', en: 'Resident Orphans' } },
      {
        value: 24500,
        suffix: '+',
        label: { bn: 'বার্ষিক সেবাগ্রহীতা', en: 'Served Yearly' },
      },
    ],
    routine: {
      title: { bn: 'দৈনিক মজলিস রুটিন', en: 'Daily Majlis Routine' },
      note: {
        bn: 'খানকাহ শরীফ • সকলের জন্য উন্মুক্ত',
        en: 'Khanqah Sharif • open to all',
      },
      items: ROUTINE.map((r) => ({
        time: toHHMM(r.t),
        name: { bn: r.bn, en: r.en },
        desc: r.d,
        // "আসর বাদ ৪:৩০" is a display override; other items auto-format.
        ...(r.t === 16.5 ? { timeLabel: r.time } : {}),
      })),
    },
    quotes: QUOTES.map((q) => ({
      text: { bn: q.bn, en: q.en },
      author: q.src,
    })),
  };
}

export async function getAboutContent(): Promise<AboutContent> {
  return {
    intro: [
      {
        bn: 'ব্রাহ্মণবাড়িয়ার নাসিরনগর উপজেলার ফান্দাউক গ্রামে অবস্থিত এই দরবার দীনি শিক্ষা, যিকির ও মানবসেবার এক কেন্দ্র। এখানে নিয়মিত মাহফিল, গ্রামভিত্তিক সভা ও শিক্ষাপ্রতিষ্ঠানের কার্যক্রম পরিচালিত হয়।',
        en: 'Located in Fandauk village of Nasirnagar upazila, Brahmanbaria, this Darbar is a centre of religious education, zikir and service to humanity. Regular mahfils, village meetings and educational institution activities are held here.',
      },
      {
        bn: 'মাসিক ও বাৎসরিক মাহফিল, গ্রামভিত্তিক সভা, ওয়াজ ও জিকির মজলিস নিয়মিত অনুষ্ঠিত হয়। এছাড়া দূরবর্তী এলাকায় সফর ও প্রচার কার্যক্রমও দরবারের নিয়মিত উদ্যোগের অংশ।',
        en: 'Monthly and annual mahfils, village meetings, and waz and zikir gatherings are held regularly. Safar and outreach to distant areas are also part of the Darbar’s regular work.',
      },
    ],
    location: [
      {
        bn: 'ঠিকানা: ফান্দাউক, নাসিরনগর, ব্রাহ্মণবাড়িয়া।',
        en: 'Address: Fandauk, Nasirnagar, Brahmanbaria.',
      },
    ],
    leadership: [
      {
        name: {
          bn: 'মাওলানা মুফতী সৈয়দ সালেহ আহমাদ মামুন আল-হোসাইনী',
          en: 'Maulana Mufti Syed Saleh Ahmad Mamun Al-Hossaini',
        },
        role: { bn: 'বর্তমান পীর সাহেব', en: 'Present Pir Sahib' },
        era: { bn: 'বর্তমান সজ্জাদানশীন', en: 'Present Sajjadanashin' },
        verify: true,
      },
    ],
    aims: [
      {
        bn: 'শরীয়ত, তরীকত, হাকীকত ও মারেফাতের আলোকে জীবন গঠনের দাওয়াত।',
        en: 'An invitation to build life in the light of Shariah, Tariqah, Haqiqat and Marifah.',
      },
    ],
    organisations: [
      {
        bn: 'বাংলাদেশ আঞ্জুমানে খাদিমুল ইসলাম',
        en: 'Bangladesh Anjumane Khadimul Islam',
      },
      {
        bn: 'যুব খাদিমুল ইসলাম',
        en: 'Jubo Khadimul Islam',
      },
      {
        bn: 'ইসলামী ছাত্র মহল',
        en: 'Islami Chhatra Mahal',
      },
    ],
  };
}

export async function getLineageContent(): Promise<LineageContent> {
  return {
    heading: { bn: 'সিলসিলা ও মাশায়েখ', en: 'Lineage & Mashayekh' },
    calligraphy: 'وَالسَّابِقُونَ السَّابِقُونَ',
    intro: {
      bn: '১৮৭৫ সালে হযরত শাহ সূফী সৈয়দ আবদুস সাত্তার (রহ.)-এর হাতে প্রতিষ্ঠিত ফান্দাউক দরবার শরীফ দেড় শতাব্দী ধরে তিতাস-মেঘনার হাওর জনপদে কুরআন-সুন্নাহর আলো, তাজকিয়ায়ে নফস ও খেদমতে খলকের মশাল জ্বালিয়ে রেখেছে। প্রতিদিন পাঁচ ওয়াক্তের জিকির হালকা, মাসিক খতমে খাজায়েগান এবং বার্ষিক ইছালে ছওয়াব মাহফিলে লক্ষাধিক হৃদয় সিক্ত হয়।',
      en: 'Founded in 1875 by Hazrat Shah Sufi Syed Abdus Sattar (RA), Fandauk Darbar Sharif has kept the lamp of Quran-Sunnah, tazkiya and service burning across the Titas-Meghna haor for 150 years. Daily zikr circles, the monthly Khwajegan khatm and the annual Isal-e-Sawab Mahfil moisten a hundred thousand hearts.',
    },
    stats: [
      { value: 4, label: { bn: 'প্রজন্মের পরম্পরা', en: 'Generations' } },
      { value: 12, suffix: '+', label: { bn: 'শাখা খানকাহ', en: 'Branch Khanqahs' } },
    ],
    shajrah: {
      button: {
        bn: 'পূর্ণ শাজরায়ে তাইয়্যিবা দেখুন',
        en: 'View Full Shajrah-e-Tayyibah',
      },
      title: { bn: 'শাজরায়ে তাইয়্যিবা', en: 'Shajrah-e-Tayyibah' },
      subtitle: {
        bn: 'সিলসিলায়ে আলিয়া ফান্দাউকিয়ার আধ্যাত্মিক পরম্পরা',
        en: 'Sacred spiritual chain of the Fandaukia Alia order',
      },
      chain: [
        {
          bn: 'সায়্যিদুল মুরসালীন হযরত মুহাম্মদ মুস্তফা ﷺ',
          en: 'Sayyidul Mursalin Hazrat Muhammad Mustafa ﷺ',
        },
        {
          bn: 'আমীরুল মু’মিনীন হযরত আলী ইবনে আবী তালিব (রা.) ও হযরত আবু বকর সিদ্দীক (রা.)',
          en: 'Amirul Mu’minin Hazrat Ali ibn Abi Talib (RA) & Hazrat Abu Bakr Siddiq (RA)',
        },
        {
          bn: 'সুলতানুল আউলিয়া হযরত শায়খ আবদুল কাদির জিলানী (রহ.) • খাজা মুঈনুদ্দীন চিশতী (রহ.) • ইমামে রব্বানী মুজাদ্দিদে আলফে সানী (রহ.)',
          en: 'Sultanul Awliya Shaykh Abdul Qadir Jilani (RA) • Khwaja Moinuddin Chishti (RA) • Imam Rabbani Mujaddid Alf Thani (RA)',
        },
        {
          bn: 'কুতুবুল আউয়াল হযরত মাওলানা শাহ সূফী সৈয়দ আবদুস সাত্তার (রহ.) — প্রতিষ্ঠাতা, ফান্দাউক দরবার শরীফ',
          en: 'Qutubul Awwal Hazrat Maulana Shah Sufi Syed Abdus Sattar (RA) — Founder, Fandauk Darbar Sharif',
        },
        {
          bn: 'হযরত মাওলানা শাহ সূফী সৈয়দ আবুল খায়ের (রহ.) ও হযরত মাওলানা শাহ সূফী সৈয়দ নাছিরুল হক (রহ.)',
          en: 'Hazrat Maulana Shah Sufi Syed Abul Khayer (RA) & Hazrat Maulana Shah Sufi Syed Nasirul Haq (RA)',
        },
        {
          bn: 'বর্তমান পীর সাহেব কেবলা হযরত মাওলানা মুফতি শাহ সূফী সৈয়দ সালেহ আহমাদ মামুন আল-হোসাইনী (মা.জি.আ.)',
          en: 'Current Pir Sahib Qibla Hazrat Maulana Mufti Shah Sufi Syed Saleh Ahmad Mamun Al-Hosaini (MJ)',
        },
      ],
      footnote: {
        bn: '“সিলসিলা হলো নূরের সেই স্রোত, যা হৃদয় থেকে হৃদয়ে প্রবাহিত হয়।”',
        en: '“The silsila is that current of light which flows from heart to heart.”',
      },
    },
  };
}

export async function getMahfilSectionContent(): Promise<MahfilSectionContent> {
  return {
    heading: {
      bn: 'মাহফিল ক্যালেন্ডার ও বুকিং',
      en: 'Mahfil Calendar & Booking',
    },
    nextChip: { bn: 'পরবর্তী বড় আয়োজন', en: 'Next Major Gathering' },
    passButton: { bn: 'ডিজিটাল মেহমান পাস', en: 'Digital Guest Pass' },
    bookButton: { bn: 'মজলিস বুকিং রিকোয়েস্ট', en: 'Majlis Booking Request' },
    cardPassButton: { bn: 'মেহমান পাস', en: 'Guest Pass' },
    cardBookButton: { bn: 'বুকিং', en: 'Book' },
  };
}

export async function getDonateSectionContent(): Promise<DonateSectionContent> {
  return {
    heading: {
      bn: 'দান করুন — সদকায়ে জারিয়া',
      en: 'Donate — Sadaqah Jariyah',
    },
    funds: [
      {
        purpose: 'orphanage',
        fundCode: 'orphanage',
        name: { bn: 'এতিমখানা ও লিল্লাহ বোর্ডিং', en: 'Yatimkhana & Lillah Boarding' },
        desc: {
          bn: '১৮০ এতিম শিশুর আশ্রয়, খাবার, শিক্ষা ও চিকিৎসা।',
          en: 'Shelter, meals, education & care for 180 orphan children.',
        },
        goal: 1200000,
        art: 'heart',
        raised: 862000,
      },
      {
        purpose: 'alia',
        fundCode: 'alia',
        name: { bn: 'কামিল মাদরাসা তহবিল', en: 'Kamil Madrasah Fund' },
        desc: {
          bn: '৬২০ তালিবে ইলমের বেতন, কিতাব ও শিক্ষক সম্মানী।',
          en: 'Tuition, books & teacher honoraria for 620 students.',
        },
        goal: 1000000,
        art: 'book',
        raised: 645000,
      },
      {
        purpose: 'general',
        fundCode: 'general',
        name: { bn: 'ফ্রি মেডিকেল ও হাওর ত্রাণ', en: 'Medical & Haor Relief' },
        desc: {
          bn: 'বিনামূল্যে চিকিৎসা, ঔষধ ও বন্যার্তদের ত্রাণ সহায়তা।',
          en: 'Free treatment, medicine & flood relief for haor communities.',
        },
        goal: 750000,
        art: 'med',
        raised: 428000,
      },
      {
        purpose: 'mahfil',
        fundCode: 'mahfil',
        name: { bn: 'মাহফিল ও মুসাফিরখানা', en: 'Mahfil & Musafirkhana' },
        desc: {
          bn: 'মেহমানদারি, লঙ্গরখানা ও মাহফিলের আয়োজন খরচ।',
          en: 'Guest hospitality, langar & mahfil arrangements.',
        },
        goal: 900000,
        art: 'users',
        raised: 512000,
      },
    ],
    // Single gateway: shurjoPay. bKash/Nagad/Rocket/card are chosen
    // inside the shurjoPay checkout, not as separate methods here.
    methods: [
      {
        id: 'shurjoPay',
        dot: '#1F6B4A',
        acct: 'via shurjoPay checkout',
        label: {
          bn: 'মোবাইল ব্যাংকিং ও কার্ড — shurjoPay গেটওয়ে',
          en: 'Mobile banking & card — via shurjoPay gateway',
        },
      },
    ],
  };
}

export async function getSectionHeadingsContent(): Promise<SectionHeadingsContent> {
  return {
    institutions: {
      heading: { bn: 'প্রতিষ্ঠান ও সমাজকল্যাণ', en: 'Institutions & Welfare' },
      stripStats: [
        { value: 620, suffix: '+', label: { bn: 'তালিবে ইলম', en: 'Students' } },
        { value: 180, label: { bn: 'আবাসিক এতিম', en: 'Resident Orphans' } },
        { value: 24500, suffix: '+', label: { bn: 'বার্ষিক রোগী সেবা', en: 'Patients / Year' } },
        { value: 32000, suffix: '+', label: { bn: 'বার্ষিক মেহমান', en: 'Guests / Year' } },
      ],
    },
    activities: {
      heading: { bn: 'কার্যক্রম ও ইসলাহী সফর', en: 'Activities & Islahi Safar' },
    },
    gallery: {
      heading: { bn: 'গ্যালারি, বয়ান ও প্রকাশনা', en: 'Gallery, Bayan & Publications' },
    },
    notices: { heading: { bn: 'নোটিশ ও সংবাদ', en: 'Notices & News' } },
    tools: { heading: { bn: 'ইসলামী টুলস', en: 'Islamic Tools' } },
  };
}

export async function getMembershipSectionContent(): Promise<MembershipSectionContent> {
  return {
    heading: {
      bn: 'সদস্যপদ — খেদমতের অংশীদার',
      en: 'Membership — Partners in Seva',
    },
    intro: {
      bn: 'ফান্দাউক দরবার শরীফ দেড় শতাব্দী ধরে কুরআন-সুন্নাহর আলো, তাজকিয়ায়ে নফস ও খেদমতে খলকের মশাল জ্বালিয়ে রেখেছে। এই খেদমতের অংশীদার হতে অর্থ নয় — আপনার সময়, শ্রম ও আন্তরিক হাজিরাই যথেষ্ট। নাম নিবন্ধন করলেই আপনি খাদেম হিসেবে দৈনিক জিকির হালকা, মাসিক খতমে খাজায়েগান, বার্ষিক মাহফিল ও সমাজসেবা কার্যক্রমে শামিল হতে পারবেন।',
      en: 'For a century and a half Fandauk Darbar Sharif has kept alight the lamp of Quran-Sunnah, tazkiya and service to creation. Partnering in this service takes no money — your time, labour and sincere presence are enough. Register your name to join the khadim fraternity in the daily zikr halqa, the monthly Khwajegan khatm, the annual mahfil and welfare service.',
    },
    duties: [
      {
        bn: 'সাপ্তাহিক জিকির হালকা ও মাসিক খতমে খাজায়েগানে নিয়মিত উপস্থিতি',
        en: 'Regular presence in the weekly zikr halqa and monthly Khwajegan khatm',
      },
      {
        bn: 'এতিমখানা ও কামিল মাদরাসার শিক্ষার্থীদের খেদমতে সহায়তা',
        en: 'Assisting the orphans and Kamil madrasah students in service',
      },
      {
        bn: 'মাহফিল ও মুসাফিরখানায় মেহমানদারি ও লঙ্গর খেদমতে অংশগ্রহণ',
        en: 'Hospitality and langar service at the mahfil and musafirkhana',
      },
      {
        bn: 'হাওর মেডিকেল ক্যাম্প ও ত্রাণ কার্যক্রমে স্বেচ্ছাসেবা',
        en: 'Volunteering in haor medical camps and relief work',
      },
      {
        bn: 'মাসিক মালফুজাত ডাইজেস্ট ও বার্ষিক প্রতিবেদন গ্রহণ',
        en: 'Receiving the monthly Malfuzat digest and the annual report',
      },
    ],
    quotes: [
      {
        text: QUOTES[1],
        author: QUOTES[1].src,
      },
      {
        text: QUOTES[3],
        author: QUOTES[3].src,
      },
    ],
    chips: [
      { bn: 'এতিম লিল্লাহ বোর্ডিং', en: 'Orphan Lillah Boarding' },
      { bn: 'কামিল মাদরাসা', en: 'Kamil Madrasah' },
      { bn: 'হাওর ত্রাণ ও চিকিৎসা', en: 'Haor Relief & Medicine' },
      { bn: 'মুসাফিরখানা', en: 'Musafirkhana' },
    ],
    freeNote: {
      bn: 'সদস্যপদ সম্পূর্ণ বিনামূল্যে — কোনো ফি বা মাসিক কিস্তি নেই। আবেদন যাচাই ও অনুমোদনের পর সদস্য আইডি কার্ড দেওয়া হয়।',
      en: 'Membership is completely free — no fee and no monthly instalment. Your member ID card is issued after your application is reviewed and approved.',
    },
  };
}

export async function getContactSectionContent(): Promise<ContactSectionContent> {
  return {
    heading: { bn: 'জিয়ারত গাইড ও যোগাযোগ', en: 'Visitor Guide & Contact' },
    road: [
      {
        bn: 'ঢাকা → বায়েজিদ/সায়েদাবাদ থেকে বাস → ভৈরব বাজার (২.৫ ঘণ্টা)',
        en: 'Dhaka → Bayezid/Sayedabad bus → Bhairab Bazar (2.5 hrs)',
      },
      {
        bn: 'ভৈরব → ব্রাহ্মণবাড়িয়া সদর (৩০ মি.) → নাসিরনগর (১ ঘণ্টা)',
        en: 'Bhairab → Brahmanbaria Sadar (30 min) → Nasirnagar (1 hr)',
      },
      {
        bn: 'নাসিরনগর বাজার → সিএনজি/অটোতে ফান্দাউক (৯ কিমি, ২০ মি.)',
        en: 'Nasirnagar Bazar → CNG/auto to Fandauk (9 km, 20 min)',
      },
    ],
    rail: [
      {
        bn: 'ঢাকা কমলাপুর → আখাউড়া জংশন (আন্তঃনগর, ~২ ঘণ্টা)',
        en: 'Dhaka Kamalapur → Akhaura Jn (intercity, ~2 hrs)',
      },
      {
        bn: 'আখাউড়া → ব্রাহ্মণবাড়িয়া সদর (১৫ মি.) → বাসে নাসিরনগর',
        en: 'Akhaura → Brahmanbaria Sadar (15 min) → bus to Nasirnagar',
      },
      {
        bn: 'মাহফিলের দিনে আখাউড়া থেকে বিশেষ শাটল সার্ভিস চলে',
        en: 'Special shuttle runs from Akhaura on Mahfil day',
      },
    ],
    etiquette: [
      {
        bn: 'অজুসহ পবিত্র অবস্থায় প্রবেশ করুন; তোরণে দুআ পড়ুন',
        en: 'Enter in wudu; recite the entry dua at the gate',
      },
      {
        bn: 'মাজারে সালাম পেশ করে কিবলামুখী হয়ে দুআ করুন',
        en: 'Offer salam at the mazar, then face qibla for dua',
      },
      {
        bn: 'জিকির হালকায় মোবাইল সাইলেন্ট রাখুন',
        en: 'Silence phones during zikr circles',
      },
      {
        bn: 'নারী-পুরুষ পৃথক ব্লক ও কাতার মেনে চলুন',
        en: 'Observe separate blocks and rows',
      },
      {
        bn: 'লঙ্গরে অপচয় করবেন না; আগে মেহমানদের সুযোগ দিন',
        en: 'Avoid waste at langar; let guests go first',
      },
      {
        bn: 'অসুস্থ ও বয়স্কদের আসনে অগ্রাধিকার দিন',
        en: 'Give seating priority to the elderly and unwell',
      },
    ],
  };
}

/** Template synth presets keyed for the audio fallback mapping. */
const SYNTH_KEYS: GalleryMediaContent['tracks'][number]['synth'][] = [
  'muraqaba',
  'khwajegan',
  'noor',
];

export async function getGalleryMediaContent(): Promise<GalleryMediaContent> {
  return {
    booksTab: { bn: 'কিতাব ও প্রকাশনা', en: 'Books & Publications' },
    audioTab: { bn: 'অডিও বয়ান ও জিকির', en: 'Audio Bayan & Zikr' },
    books: BOOKS.map((b) => ({
      title: b.t,
      author: b.a,
      year: b.y,
      pages: b.p,
      excerpts: b.ex,
    })),
    tracks: AUDIO_TRACKS.map((t, i) => ({
      title: t.t,
      desc: t.d,
      synth: SYNTH_KEYS[i] ?? 'muraqaba',
    })),
  };
}

export async function getHistorySectionContent(): Promise<HistorySectionContent> {
  return {
    heading: { bn: 'ইতিহাস ও ঐতিহ্য', en: 'History & Heritage' },
  };
}

export async function getHistoryEntries(): Promise<HistoryEntry[]> {
  return [
    {
      id: 'history-1',
      verify: true,
      dateLabel: { bn: 'প্রায় এক শতাব্দী আগে', en: 'About a century ago' },
      title: { bn: 'ফান্দাউকে বসতি স্থাপন', en: 'Settling in Fandauk' },
      body: {
        bn: 'সিপাহসালার সৈয়দ নাছির উদ্দিন (রহ.)-এর বংশধর সৈয়দ আফতাব উদ্দিন সাহেব নাছিরপুর থেকে এসে ফান্দাউকে বসতি স্থাপন করেন।',
        en: 'Syed Aftab Uddin, a descendant of Sipahsalar Syed Nasir Uddin (R.), came from Nasirpur and settled in Fandauk.',
      },
    },
    {
      id: 'history-2',
      verify: true,
      dateLabel: { bn: 'পরবর্তী সময়', en: 'The period that followed' },
      title: { bn: 'দাওয়াতের বিস্তার', en: 'The spread of the invitation' },
      body: {
        bn: 'হযরত সৈয়দ আব্দুস সাত্তার (রহ.) ও হযরত সৈয়দ নাছিরুল হক মাছুম (রহ.)-এর মাধ্যমে দরবারের দাওয়াত বিস্তৃত হয়।',
        en: 'Through Hazrat Syed Abdus Sattar (R.) and Hazrat Syed Nasirul Haque Masum (R.), the Darbar’s invitation spread widely.',
      },
    },
    {
      id: 'history-3',
      verify: true,
      dateLabel: { bn: '১৯৫৯', en: '1959' },
      title: {
        bn: 'আলিয়া মাদ্রাসা প্রতিষ্ঠা',
        en: 'Founding of the Alia Madrasa',
      },
      body: {
        bn: 'ফান্দাউক মদিনাতুল উলুম আলিয়া মাদরাসা প্রতিষ্ঠা।',
        en: 'Fandauk Madinat-ul-Ulum Alia Madrasa was founded.',
      },
    },
    {
      id: 'history-4',
      verify: true,
      dateLabel: { bn: '১৯৮৬', en: '1986' },
      title: {
        bn: 'হাফিজিয়া মাদ্রাসা প্রতিষ্ঠা',
        en: 'Founding of the Hafizia Madrasa',
      },
      body: {
        bn: 'ফান্দাউক মদিনাতুল উলুম হাফিজিয়া মাদরাসা প্রতিষ্ঠা।',
        en: 'Fandauk Madinat-ul-Ulum Hafizia Madrasa was founded.',
      },
    },
  ];
}

export async function getContactInfo(): Promise<ContactInfo> {
  return {
    address: {
      bn: 'ফান্দাউক, নাসিরনগর, ব্রাহ্মণবাড়িয়া',
      en: 'Fandauk, Nasirnagar, Brahmanbaria',
    },
    phones: [
      '[ফোন নম্বর শীঘ্রই যুক্ত হবে]',
      '[আরেকটি নম্বর শীঘ্রই যুক্ত হবে]',
    ],
    phonesNeedVerification: true,
    email: {
      bn: '[ইমেইল শীঘ্রই যুক্ত হবে]',
      en: '[Email coming soon]',
    },
    officeHours: {
      bn: '[কার্যালয়ের সময় শীঘ্রই যুক্ত হবে]',
      en: '[Office hours coming soon]',
    },
    officeHoursNeedVerification: true,
    mapQuery: 'Fandauk, Nasirnagar, Brahmanbaria',
  };
}

/** Demo blog posts (Article kind=blog) behind the mock seam. */
const sampleArticles: Notice[] = [
  {
    id: 'sample-blog-1',
    slug: 'winter-assistance-2026',
    kind: 'blog',
    status: 'published',
    category: 'general',
    dateLabel: { bn: '১০ ডিসেম্বর ২০২৬', en: '10 December 2026' },
    excerpt: {
      bn: 'এই শীতে দরবারের পক্ষ থেকে অসহায় পরিবারের মধ্যে শীতবস্ত্র বিতরণের পরিকল্পনা ও অংশগ্রহণের উপায়।',
      en: 'How the Darbar is preparing to distribute winter clothing to families in need this season, and how to take part.',
    },
    title: {
      bn: 'শীতকালীন সহায়তা কার্যক্রমের প্রস্তুতি',
      en: 'Preparing the winter assistance program',
    },
    body: {
      bn: 'প্রতি বছরের মতো এ বছরও শীতকালীন সহায়তা কার্যক্রমের প্রস্তুতি চলছে। স্বেচ্ছাসেবক ও দাতাদের অংশগ্রহণের জন্য যোগাযোগ পৃষ্ঠা থেকে বার্তা পাঠানোর অনুরোধ করা হলো।',
      en: 'Preparations are under way for this year’s winter assistance program, as every year. Volunteers and donors are invited to get in touch via the contact page.',
    },
    tags: [
      {
        slug: 'winter',
        name: { bn: 'winter', en: 'winter' },
      },
    ],
  },
  {
    id: 'sample-blog-2',
    slug: 'signs-of-a-beneficial-gathering',
    kind: 'blog',
    status: 'published',
    category: 'news',
    dateLabel: { bn: '২ ডিসেম্বর ২০২৬', en: '2 December 2026' },
    excerpt: {
      bn: 'মাহফিলের পরিবেশ, আদব ও উপকারিতা নিয়ে সংক্ষিপ্ত আলোচনা।',
      en: 'A short reflection on the atmosphere, etiquette and benefit of the mahfil gathering.',
    },
    title: {
      bn: 'উপকারী মজলিসের পরিচয়',
      en: 'Signs of a beneficial gathering',
    },
    body: {
      bn: 'মাহফিলে উপস্থিতি, মনোযোগ ও দোয়ার মাধ্যমে অন্তরের প্রশান্তি লাভের কথা মনে করিয়ে দেওয়া হলো।',
      en: 'Attending the mahfil with attention and prayer brings tranquility to the heart.',
    },
  },
];

export async function getAllArticles(): Promise<Notice[]> {
  return [...sampleArticles];
}

export async function getArticleBySlug(
  slug: string,
): Promise<Notice | null> {
  return sampleArticles.find((a) => a.slug === slug) ?? null;
}
