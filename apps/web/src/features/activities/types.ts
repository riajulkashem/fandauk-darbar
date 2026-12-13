import type { Locale } from '@/i18n/routing';

export interface Activity {
  id: string;
  title: Record<Locale, string>;
  dateLabel: Record<Locale, string>;
  venue: Record<Locale, string>;
  /** e.g. bimonthly / quarterly recurrence note, when applicable. */
  recurrenceLabel?: Record<Locale, string>;
}

export interface SafarTrip {
  id: string;
  destination: Record<Locale, string>;
  dateLabel: Record<Locale, string>;
  note: Record<Locale, string>;
}
