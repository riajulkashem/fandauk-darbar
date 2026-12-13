import type { Activity, SafarTrip } from './types';

/** Sample data (UI phase). Phase 3: swap bodies for API fetches. [VERIFY] schedules. */
export async function getUpcomingActivities(): Promise<Activity[]> {
  return [
    {
      id: 'sample-activity-1',
      title: {
        bn: 'গ্রামভিত্তিক সভা — কেন্দ্রীয় পাড়া',
        en: 'Village meeting — central para',
      },
      dateLabel: { bn: 'আগামী শুক্রবার, বাদ জুমা', en: 'Next Friday, after Jumu’ah' },
      venue: { bn: 'দরবার শরীফ', en: 'Darbar Sharif' },
    },
    {
      id: 'sample-activity-2',
      title: {
        bn: 'দ্বিমাসিক জিকির মজলিস',
        en: 'Bimonthly zikir majlis',
      },
      dateLabel: { bn: 'মাসের দ্বিতীয় বৃহস্পতিবার', en: 'Second Thursday of the month' },
      venue: { bn: 'দরবার শরীফ প্রাঙ্গণ', en: 'Darbar Sharif premises' },
      recurrenceLabel: { bn: 'দ্বিমাসিক', en: 'Bimonthly' },
    },
    {
      id: 'sample-activity-3',
      title: {
        bn: 'ত্রৈমাসিক পর্যালোচনা সভা',
        en: 'Quarterly review meeting',
      },
      dateLabel: { bn: 'ত্রৈমাসিকের শেষ শুক্রবার', en: 'Last Friday of the quarter' },
      venue: { bn: '[স্থান শীঘ্রই যুক্ত হবে]', en: '[Venue coming soon]' },
      recurrenceLabel: { bn: 'ত্রৈমাসিক', en: 'Quarterly' },
    },
  ];
}

export async function getUpcomingSafars(): Promise<SafarTrip[]> {
  return [
    {
      id: 'sample-safar-1',
      destination: { bn: 'মুছাপুর', en: 'Mushapur' },
      dateLabel: { bn: '[তারিখ শীঘ্রই ঘোষণা হবে]', en: '[Date to be announced]' },
      note: {
        bn: 'সফরে অংশগ্রহণে আগ্রহীদের নিচের ফর্মে নিবন্ধনের অনুরোধ পাঠান।',
        en: 'Those wishing to join the safar are requested to register using the form below.',
      },
    },
  ];
}
