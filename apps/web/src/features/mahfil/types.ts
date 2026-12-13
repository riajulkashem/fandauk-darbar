import type { Locale } from '@/i18n/routing';

export type MahfilStatus = 'open' | 'full' | 'completed';

export interface Mahfil {
  id: string;
  title: Record<Locale, string>;
  /** Display date incl. Hijri note, e.g. "শুক্রবার, ১৯ ডিসেম্বর · ২৮ জমাদিউস সানি". */
  dateLabel: Record<Locale, string>;
  venue: Record<Locale, string>;
  timeLabel: string;
  status: MahfilStatus;
  hasOpenSlot: boolean;
}
