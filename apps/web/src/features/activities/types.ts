import type { Locale } from '@/i18n/routing';

/** Activity grouping behind the page tabs (final plan §5.8). */
export type ActivityCategory = 'village' | 'darbar' | 'recurring';

export interface Activity {
  id: string;
  category: ActivityCategory;
  title: Record<Locale, string>;
  dateLabel: Record<Locale, string>;
  venue: Record<Locale, string>;
  /** e.g. bimonthly / quarterly recurrence note, when applicable. */
  recurrenceLabel?: Record<Locale, string>;
}

export interface SafarTrip {
  id: string;
  slug: string;
  destination: Record<Locale, string>;
  dateLabel: Record<Locale, string>;
  routeLabel: Record<Locale, string>;
  costLabel: Record<Locale, string>;
  seatsLabel: Record<Locale, string>;
  note: Record<Locale, string>;
  status: 'upcoming' | 'past';
  /** Details awaiting Darbar confirmation — render VerifyTag. */
  verify?: boolean;
}
