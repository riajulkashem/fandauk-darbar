import type {
  AboutContent,
  ContactInfo,
  HistoryEntry,
  Notice,
} from './types';

/**
 * Sample data (UI phase). Phase 3 replaces bodies with API fetches.
 * All factual Darbar details are placeholders pending confirmation
 * (website-plan §10 [VERIFY]) — swap here, pages do not change.
 */

const sampleNotices: Notice[] = [
  {
    id: 'sample-notice-1',
    pinned: true,
    dateLabel: { bn: '১২ ডিসেম্বর ২০২৬', en: '12 December 2026' },
    title: {
      bn: 'বার্ষিক মাহফিলের প্রস্তুতি সভা',
      en: 'Preparation meeting for the annual mahfil',
    },
    body: {
      bn: 'আগামী সভায় সকল কমিটির সদস্যদের উপস্থিত থাকার জন্য অনুরোধ করা হলো।',
      en: 'All committee members are requested to attend the upcoming meeting.',
    },
  },
  {
    id: 'sample-notice-2',
    institutionSlug: 'hafizi-madrasa',
    dateLabel: { bn: '৮ ডিসেম্বর ২০২৬', en: '8 December 2026' },
    title: {
      bn: 'মাদ্রাসায় ভর্তি চলছে',
      en: 'Admissions open at the madrasa',
    },
    body: {
      bn: 'হাফিজী ও আলিয়া বিভাগে নতুন শিক্ষাবর্ষের ভর্তি শুরু হয়েছে। বিস্তারিত অফিসে যোগাযোগ করুন।',
      en: 'Admissions for the new session have begun in the Hifzi and Alia sections. Contact the office for details.',
    },
  },
  {
    id: 'sample-notice-3',
    dateLabel: { bn: '২ ডিসেম্বর ২০২৬', en: '2 December 2026' },
    title: {
      bn: 'গ্রামভিত্তিক সভার সময়সূচি প্রকাশ',
      en: 'Village meeting schedule published',
    },
    body: {
      bn: 'এই মাসের গ্রামভিত্তিক সভার তালিকা কার্যক্রম পৃষ্ঠায় দেওয়া হয়েছে।',
      en: 'This month’s village meeting list is available on the activities page.',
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

export async function getAboutContent(): Promise<AboutContent> {
  return {
    intro: [
      {
        bn: 'ফান্দাউক দরবার শরীফ এলাকার মানুষের জন্য ইবাদত, শিক্ষা ও সেবার একটি পরিচিত ঠিকানা। এখানে নিয়মিত মাহফিল, গ্রামভিত্তিক সভা এবং শিক্ষা প্রতিষ্ঠানের কার্যক্রম পরিচালিত হয়।',
        en: 'Fandauk Darbar Sharif is a familiar place of worship, education and service for the people of the area. Regular mahfils, village meetings and educational institution activities are held here.',
      },
      {
        bn: 'এই ওয়েবসাইটের মাধ্যমে দরবারের মাহফিল ক্যালেন্ডার, প্রতিষ্ঠানসমূহের তথ্য, দান এবং ইসলামিক টুলস সবার কাছে পৌঁছে দেওয়াই আমাদের উদ্দেশ্য।',
        en: 'The purpose of this website is to bring the Darbar’s mahfil calendar, institution information, donations and Islamic tools within everyone’s reach.',
      },
    ],
    sections: [
      {
        heading: { bn: 'আমাদের কার্যক্রম', en: 'Our activities' },
        paragraphs: [
          {
            bn: 'মাসিক ও বাৎসরিক মাহফিল, গ্রামভিত্তিক সভা, ওয়াজ ও জিকির মজলিস নিয়মিত অনুষ্ঠিত হয়। দূরবর্তী এলাকায় সফর ও প্রচার কার্যক্রমও দরবারের নিয়মিত উদ্যোগের অংশ।',
            en: 'Monthly and annual mahfils, village meetings, and waz and zikir gatherings are held regularly. Safar and outreach to distant areas are also part of the Darbar’s regular work.',
          },
        ],
      },
      {
        heading: { bn: 'শিক্ষা ও সেবা', en: 'Education and service' },
        paragraphs: [
          {
            bn: 'হাফিজী ও আলিয়া মাদ্রাসা পরিচালনার পাশাপাশি এতিম শিক্ষার্থীদের পড়াশোনা ও বসবাসের ব্যবস্থা করা হয়। এসব কাজে দাতা সদস্য ও শুভানুধ্যায়ীদের দান গুরুত্বপূর্ণ ভূমিকা রাখে।',
            en: 'Alongside running the Hafizi and Alia madrasas, arrangements are made for orphan students’ study and residence. The donations of donor members and well-wishers play a vital role in this work.',
          },
        ],
      },
    ],
  };
}

export async function getHistoryEntries(): Promise<HistoryEntry[]> {
  return [
    {
      id: 'sample-history-1',
      dateLabel: { bn: 'প্রতিষ্ঠার সূচনা', en: 'The beginning' },
      title: {
        bn: 'দরবারের ভিত্তি',
        en: 'Foundation of the Darbar',
      },
      body: {
        bn: 'স্থানীয় মুসল্লিদের উদ্যোগে দরবারের কার্যক্রমের সূচনা হয়। [VERIFY — প্রতিষ্ঠার সঠিক সাল ও ইতিহাস দরবার থেকে নিশ্চিত করে যুক্ত হবে।]',
        en: 'The Darbar’s activities began at the initiative of local worshippers. [VERIFY — the founding year and history will be added once confirmed by the Darbar.]',
      },
    },
    {
      id: 'sample-history-2',
      dateLabel: { bn: 'শিক্ষা প্রতিষ্ঠানের উদ্যোগ', en: 'Educational institutions' },
      title: {
        bn: 'মাদ্রাসা প্রতিষ্ঠা',
        en: 'Founding of the madrasas',
      },
      body: {
        bn: 'এলাকার শিক্ষার্থীদের দ্বীনি শিক্ষার সুবিধার্থে মাদ্রাসা প্রতিষ্ঠার উদ্যোগ নেওয়া হয়। [VERIFY — সাল ও বিস্তারিত যুক্ত হবে।]',
        en: 'The madrasas were founded to provide religious education for local students. [VERIFY — years and details to be added.]',
      },
    },
    {
      id: 'sample-history-3',
      dateLabel: { bn: 'বর্তমান সময়', en: 'Today' },
      title: {
        bn: 'ডিজিটাল যুগে দরবার',
        en: 'The Darbar in the digital age',
      },
      body: {
        bn: 'এখন দরবারের তথ্য, মাহফিল সূচি ও দানের সুবিধা এই ওয়েবসাইটের মাধ্যমে সবার কাছে পৌঁছানো হচ্ছে।',
        en: 'Today the Darbar’s information, mahfil schedule and donation facilities reach everyone through this website.',
      },
    },
  ];
}

export async function getContactInfo(): Promise<ContactInfo> {
  return {
    address: {
      bn: '[দরবারের পূর্ণ ঠিকানা শীঘ্রই যুক্ত হবে]',
      en: '[Full Darbar address coming soon]',
    },
    phones: ['[ফোন নম্বর শীঘ্রই যুক্ত হবে]'],
    email: '[email protected]',
    officeHours: {
      bn: 'প্রতিদিন সকাল ৯টা — সন্ধ্যা ৬টা [VERIFY]',
      en: 'Every day 9 AM — 6 PM [VERIFY]',
    },
    mapEmbedUrl: null,
  };
}
