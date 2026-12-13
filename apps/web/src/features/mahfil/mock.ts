import type { Mahfil, MahfilType } from './types';

/**
 * Sample mahfil schedule (UI phase) behind the mahfil repository seam.
 * Phase 3 replaces bodies with API fetches. Recurring-pattern entries
 * (weekly milad, annual Isale Sawab) are flagged `verify` until the
 * Darbar confirms them (final plan §5.4/§12).
 */

const BRAHMANBARIA = {
  id: 'brahmanbaria',
  label: { bn: 'ব্রাহ্মণবাড়িয়া', en: 'Brahmanbaria' } as const,
};

const mahfils: Mahfil[] = [
  {
    id: 'm-monthly-dec',
    slotId: 'slot-dec-monthly',
    type: 'monthly',
    districtId: BRAHMANBARIA.id,
    districtLabel: BRAHMANBARIA.label,
    dateISO: '2026-12-19',
    timeLabel: '3:00 PM',
    status: 'open',
    title: {
      bn: 'মাসিক মাহফিল ও জিকির মজলিস',
      en: 'Monthly Mahfil & Zikir Majlis',
    },
    venue: { bn: 'দরবার শরীফ প্রাঙ্গণ', en: 'Darbar Sharif premises' },
  },
  {
    id: 'm-weekly-milad',
    slotId: 'slot-dec-weekly',
    type: 'weekly',
    districtId: BRAHMANBARIA.id,
    districtLabel: BRAHMANBARIA.label,
    dateISO: '2026-12-17',
    timeLabel: '8:00 PM',
    status: 'requested',
    verify: true,
    title: {
      bn: 'সাপ্তাহিক মিলাদ মাহফিল (বৃহস্পতিবার)',
      en: 'Weekly Milad Mahfil (Thursday)',
    },
    venue: { bn: 'দরবার শরীফ', en: 'Darbar Sharif' },
  },
  {
    id: 'm-weekly-2',
    slotId: 'slot-dec-weekly-2',
    type: 'weekly',
    districtId: 'cumilla',
    districtLabel: { bn: 'কুমিল্লা', en: 'Cumilla' },
    dateISO: '2026-12-24',
    timeLabel: '8:00 PM',
    status: 'open',
    verify: true,
    title: {
      bn: 'সাপ্তাহিক মিলাদ মাহফিল (বৃহস্পতিবার)',
      en: 'Weekly Milad Mahfil (Thursday)',
    },
    venue: { bn: '[স্থান যাচাই প্রয়োজন]', en: '[Venue to be verified]' },
  },
  {
    id: 'm-annual-isale-sawab',
    slotId: 'slot-isale-sawab',
    type: 'annual',
    districtId: BRAHMANBARIA.id,
    districtLabel: BRAHMANBARIA.label,
    dateISO: '2027-02-26',
    timeLabel: '[সময় যাচাই প্রয়োজন]',
    status: 'booked',
    verify: true,
    title: {
      bn: 'বার্ষিক ইসালে সাওয়াব মাহফিল (ফাল্গুনের শেষ শুক্রবার)',
      en: 'Annual Isale Sawab Mahfil (last Friday of Falgun)',
    },
    venue: { bn: 'দরবার শরীফ প্রাঙ্গণ', en: 'Darbar Sharif premises' },
  },
  {
    id: 'm-monthly-jan',
    type: 'monthly',
    districtId: BRAHMANBARIA.id,
    districtLabel: BRAHMANBARIA.label,
    dateISO: '2027-01-16',
    timeLabel: '3:00 PM',
    status: 'booked',
    title: {
      bn: 'মাসিক মাহফিল ও জিকির মজলিস',
      en: 'Monthly Mahfil & Zikir Majlis',
    },
    venue: { bn: 'দরবার শরীফ প্রাঙ্গণ', en: 'Darbar Sharif premises' },
  },
  {
    id: 'm-special-dec',
    slotId: 'slot-dec-special',
    type: 'other',
    districtId: 'dhaka',
    districtLabel: { bn: 'ঢাকা', en: 'Dhaka' },
    dateISO: '2026-12-28',
    timeLabel: '6:00 PM',
    status: 'requested',
    title: {
      bn: 'বিশেষ মিলাদ ও দোয়া মাহফিল',
      en: 'Special Milad & Dua Mahfil',
    },
    venue: { bn: '[স্থান যাচাই প্রয়োজন]', en: '[Venue to be verified]' },
  },
  {
    id: 'm-past-nov',
    type: 'monthly',
    districtId: BRAHMANBARIA.id,
    districtLabel: BRAHMANBARIA.label,
    dateISO: '2026-11-20',
    timeLabel: '3:00 PM',
    status: 'completed',
    title: {
      bn: 'মাসিক মাহফিল ও জিকির মজলিস',
      en: 'Monthly Mahfil & Zikir Majlis',
    },
    venue: { bn: 'দরবার শরীফ প্রাঙ্গণ', en: 'Darbar Sharif premises' },
  },
  {
    id: 'm-past-oct',
    type: 'monthly',
    districtId: BRAHMANBARIA.id,
    districtLabel: BRAHMANBARIA.label,
    dateISO: '2026-10-17',
    timeLabel: '3:00 PM',
    status: 'completed',
    title: {
      bn: 'মাসিক মাহফিল ও জিকির মজলিস',
      en: 'Monthly Mahfil & Zikir Majlis',
    },
    venue: { bn: 'দরবার শরীফ প্রাঙ্গণ', en: 'Darbar Sharif premises' },
  },
  {
    id: 'm-past-aug',
    type: 'monthly',
    districtId: 'sylhet',
    districtLabel: { bn: 'সিলেট', en: 'Sylhet' },
    dateISO: '2026-08-21',
    timeLabel: '4:00 PM',
    status: 'completed',
    title: {
      bn: 'মাসিক মাহফিল (সিলেট)',
      en: 'Monthly Mahfil (Sylhet)',
    },
    venue: { bn: '[স্থান যাচাই প্রয়োজন]', en: '[Venue to be verified]' },
  },
  {
    id: 'm-weekly-jan',
    slotId: 'slot-jan-weekly',
    type: 'weekly',
    districtId: 'cumilla',
    districtLabel: { bn: 'কুমিল্লা', en: 'Cumilla' },
    dateISO: '2027-01-08',
    timeLabel: '8:00 PM',
    status: 'open',
    verify: true,
    title: {
      bn: 'সাপ্তাহিক মিলাদ মাহফিল (বৃহস্পতিবার)',
      en: 'Weekly Milad Mahfil (Thursday)',
    },
    venue: { bn: '[স্থান যাচাই প্রয়োজন]', en: '[Venue to be verified]' },
  },
  {
    id: 'm-monthly-feb',
    type: 'monthly',
    districtId: BRAHMANBARIA.id,
    districtLabel: BRAHMANBARIA.label,
    dateISO: '2027-02-20',
    timeLabel: '3:00 PM',
    status: 'booked',
    title: {
      bn: 'মাসিক মাহফিল ও জিকির মজলিস',
      en: 'Monthly Mahfil & Zikir Majlis',
    },
    venue: { bn: 'দরবার শরীফ প্রাঙ্গণ', en: 'Darbar Sharif premises' },
  },
  {
    id: 'm-annual-mar',
    slotId: 'slot-annual-2027',
    type: 'annual',
    districtId: 'dhaka',
    districtLabel: { bn: 'ঢাকা', en: 'Dhaka' },
    dateISO: '2027-03-05',
    timeLabel: '9:00 AM',
    status: 'open',
    title: {
      bn: 'বার্ষিক ওয়াজ মাহফিল',
      en: 'Annual Waz Mahfil',
    },
    venue: { bn: '[স্থান যাচাই প্রয়োজন]', en: '[Venue to be verified]' },
  },
  {
    id: 'm-other-jan',
    slotId: 'slot-jan-special',
    type: 'other',
    districtId: BRAHMANBARIA.id,
    districtLabel: BRAHMANBARIA.label,
    dateISO: '2027-01-25',
    timeLabel: '6:00 PM',
    status: 'requested',
    title: {
      bn: 'বিশেষ দোয়া মাহফিল',
      en: 'Special Dua Mahfil',
    },
    venue: { bn: 'দরবার শরীফ', en: 'Darbar Sharif' },
  },
];

export interface MahfilListFilter {
  year?: string;
  type?: MahfilType;
  districtId?: string;
}

export async function getMahfils(
  filter: MahfilListFilter = {},
): Promise<Mahfil[]> {
  return mahfils
    .filter((m) => !filter.type || m.type === filter.type)
    .filter((m) => !filter.districtId || m.districtId === filter.districtId)
    .filter((m) => !filter.year || m.dateISO.startsWith(filter.year))
    .sort((a, b) => a.dateISO.localeCompare(b.dateISO));
}

export async function getNextMahfil(): Promise<Mahfil | null> {
  const upcoming = await getMahfils();
  return (
    upcoming.find((m) => m.status === 'open') ??
    upcoming.find((m) => m.status !== 'completed') ??
    null
  );
}

export async function getMahfilBySlotId(
  slotId: string,
): Promise<Mahfil | null> {
  return mahfils.find((m) => m.slotId === slotId) ?? null;
}
