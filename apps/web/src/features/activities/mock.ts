import type { Activity, SafarTrip } from './types';

/**
 * Sample data (UI phase) behind the activities repository seam.
 * Schedules/destinations are placeholders until confirmed (§12 [VERIFY]).
 */
export async function getActivities(): Promise<Activity[]> {
  return [
    {
      id: 'sample-activity-1',
      category: 'village',
      title: {
        bn: 'গ্রামভিত্তিক সভা — কেন্দ্রীয় পাড়া',
        en: 'Village meeting — central para',
      },
      dateLabel: { bn: 'আগামী শুক্রবার, বাদ জুমা', en: 'Next Friday, after Jumu’ah' },
      venue: { bn: 'দরবার শরীফ', en: 'Darbar Sharif' },
    },
    {
      id: 'sample-activity-2',
      category: 'village',
      title: {
        bn: 'গ্রামভিত্তিক সভা — উত্তর পাড়া',
        en: 'Village meeting — north para',
      },
      dateLabel: { bn: 'আগামী শনিবার, বাদ মাগরিব', en: 'Next Saturday, after Maghrib' },
      venue: { bn: '[স্থান যাচাই প্রয়োজন]', en: '[Venue to be verified]' },
    },
    {
      id: 'sample-activity-3',
      category: 'darbar',
      title: {
        bn: 'মাহফিল প্রস্তুতি কার্যক্রম',
        en: 'Mahfil preparation activities',
      },
      dateLabel: { bn: 'প্রতিদিন বিকেল থেকে', en: 'Daily from afternoon' },
      venue: { bn: 'দরবার শরীফ প্রাঙ্গণ', en: 'Darbar Sharif premises' },
    },
    {
      id: 'sample-activity-4',
      category: 'recurring',
      title: {
        bn: 'দ্বিমাসিক জিকির মজলিস',
        en: 'Bimonthly zikir majlis',
      },
      dateLabel: { bn: 'মাসের দ্বিতীয় বৃহস্পতিবার', en: 'Second Thursday of the month' },
      venue: { bn: 'দরবার শরীফ প্রাঙ্গণ', en: 'Darbar Sharif premises' },
      recurrenceLabel: { bn: 'দ্বিমাসিক', en: 'Bimonthly' },
    },
    {
      id: 'sample-activity-5',
      category: 'recurring',
      title: {
        bn: 'ত্রৈমাসিক পর্যালোচনা সভা',
        en: 'Quarterly review meeting',
      },
      dateLabel: { bn: 'ত্রৈমাসিকের শেষ শুক্রবার', en: 'Last Friday of the quarter' },
      venue: { bn: '[স্থান যাচাই প্রয়োজন]', en: '[Venue to be verified]' },
      recurrenceLabel: { bn: 'ত্রৈমাসিক', en: 'Quarterly' },
    },
    {
      id: 'sample-activity-6',
      category: 'village',
      title: {
        bn: 'গ্রামভিত্তিক সভা — দক্ষিণ পাড়া',
        en: 'Village meeting — south para',
      },
      dateLabel: { bn: 'আগামী রবিবার, বাদ আসর', en: 'Next Sunday, after Asr' },
      venue: { bn: '[স্থান যাচাই প্রয়োজন]', en: '[Venue to be verified]' },
    },
    {
      id: 'sample-activity-7',
      category: 'darbar',
      title: {
        bn: 'দরবার পরিষ্কার-পরিচ্ছন্নতা কার্যক্রম',
        en: 'Darbar cleaning activity',
      },
      dateLabel: { bn: 'প্রতি শুক্রবার সকাল ৯টা', en: 'Every Friday at 9 AM' },
      venue: { bn: 'দরবার শরীফ প্রাঙ্গণ', en: 'Darbar Sharif premises' },
    },
    {
      id: 'sample-activity-8',
      category: 'recurring',
      title: {
        bn: 'মাসিক পর্যালোচনা সভা',
        en: 'Monthly review meeting',
      },
      dateLabel: { bn: 'প্রতি মাসের শেষ শনিবার', en: 'Last Saturday of every month' },
      venue: { bn: 'দরবার শরীফ', en: 'Darbar Sharif' },
      recurrenceLabel: { bn: 'মাসিক', en: 'Monthly' },
    },
  ];
}

export async function getSafars(): Promise<SafarTrip[]> {
  return [
    {
      id: 'sample-safar-1',
      slug: 'mushapur',
      status: 'upcoming',
      itinerary: [],
      verify: true,
      destination: { bn: 'মুছাপুর', en: 'Mushapur' },
      dateLabel: { bn: '[তারিখ শীঘ্রই ঘোষণা হবে]', en: '[Date to be announced]' },
      routeLabel: {
        bn: 'ফান্দাউক থেকে মুছাপুর (যাতায়াতের ব্যবস্থা যাচাই প্রয়োজন)',
        en: 'Fandauk to Mushapur (transport to be verified)',
      },
      costLabel: {
        bn: '[খরচ যাচাই প্রয়োজন]',
        en: '[Cost to be verified]',
      },
      seatsLabel: {
        bn: '[আসন সংখ্যা যাচাই প্রয়োজন]',
        en: '[Seat count to be verified]',
      },
      note: {
        bn: 'সফরে অংশগ্রহণে আগ্রহীদের নিবন্ধনের অনুরোধ পাঠান। নিশ্চিতকরণের জন্য দরবার থেকে কল করা হবে।',
        en: 'Those wishing to join the safar are requested to register. The Darbar will call to confirm.',
      },
    },
    {
      id: 'sample-safar-2',
      slug: 'mushapur-2025',
      status: 'past',
      itinerary: [],
      verify: true,
      destination: { bn: 'মুছাপুর', en: 'Mushapur' },
      dateLabel: { bn: '২০২৫ [সঠিক তারিখ যাচাই প্রয়োজন]', en: '2025 [exact date to be verified]' },
      routeLabel: {
        bn: 'ফান্দাউক থেকে মুছাপুর',
        en: 'Fandauk to Mushapur',
      },
      costLabel: {
        bn: '[খরচ যাচাই প্রয়োজন]',
        en: '[Cost to be verified]',
      },
      seatsLabel: {
        bn: '[আসন সংখ্যা যাচাই প্রয়োজন]',
        en: '[Seat count to be verified]',
      },
      note: {
        bn: '২০২৫ সালের সফর সম্পন্ন হয়েছে।',
        en: 'The 2025 safar has been completed.',
      },
    },
    {
      id: 'sample-safar-3',
      slug: 'sylhet',
      status: 'upcoming',
      itinerary: [],
      verify: true,
      destination: { bn: 'সিলেট', en: 'Sylhet' },
      dateLabel: { bn: '[তারিখ শীঘ্রই ঘোষণা হবে]', en: '[Date to be announced]' },
      routeLabel: {
        bn: 'ফান্দাউক থেকে সিলেট (যাতায়াতের ব্যবস্থা যাচাই প্রয়োজন)',
        en: 'Fandauk to Sylhet (transport to be verified)',
      },
      costLabel: {
        bn: '[খরচ যাচাই প্রয়োজন]',
        en: '[Cost to be verified]',
      },
      seatsLabel: {
        bn: '[আসন সংখ্যা যাচাই প্রয়োজন]',
        en: '[Seat count to be verified]',
      },
      note: {
        bn: 'সিলেট সফরে অংশগ্রহণে আগ্রহীদের নিবন্ধনের অনুরোধ পাঠান।',
        en: 'Those wishing to join the Sylhet safar are requested to register.',
      },
    },
    {
      id: 'sample-safar-4',
      slug: 'mushapur-2024',
      status: 'past',
      itinerary: [],
      verify: true,
      destination: { bn: 'মুছাপুর', en: 'Mushapur' },
      dateLabel: { bn: '২০২৪ [সঠিক তারিখ যাচাই প্রয়োজন]', en: '2024 [exact date to be verified]' },
      routeLabel: {
        bn: 'ফান্দাউক থেকে মুছাপুর',
        en: 'Fandauk to Mushapur',
      },
      costLabel: {
        bn: '[খরচ যাচাই প্রয়োজন]',
        en: '[Cost to be verified]',
      },
      seatsLabel: {
        bn: '[আসন সংখ্যা যাচাই প্রয়োজন]',
        en: '[Seat count to be verified]',
      },
      note: {
        bn: '২০২৪ সালের সফর সম্পন্ন হয়েছে।',
        en: 'The 2024 safar has been completed.',
      },
    },
  ];
}

export async function getSafarBySlug(
  slug: string,
): Promise<SafarTrip | null> {
  return (await getSafars()).find((s) => s.slug === slug) ?? null;
}
