import type { Mahfil } from './types';

/** Sample data (UI phase). Phase 3: swap body for an API fetch. [VERIFY] real schedule. */
export async function getNextMahfil(): Promise<Mahfil | null> {
  return {
    id: 'sample-mahfil-1',
    title: {
      bn: 'মাসিক মাহফিল ও জিকির মজলিস',
      en: 'Monthly Mahfil & Zikir Majlis',
    },
    dateLabel: {
      bn: 'শুক্রবার, ১৯ ডিসেম্বর ২০২৬ · ২৮ জমাদিউস সানি ১৪৪৮',
      en: 'Friday, 19 December 2026 · 28 Jumada al-Akhirah 1448',
    },
    venue: { bn: 'দরবার শরীফ প্রাঙ্গণ', en: 'Darbar Sharif premises' },
    timeLabel: '3:00 PM',
    status: 'open',
    hasOpenSlot: true,
  };
}
