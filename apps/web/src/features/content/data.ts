import type { Notice } from './types';

/** Sample data (UI phase). Phase 3: swap body for an API fetch. [VERIFY] real notices. */
export async function getLatestNotices(limit = 3): Promise<Notice[]> {
  const notices: Notice[] = [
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
  return notices.slice(0, limit);
}
