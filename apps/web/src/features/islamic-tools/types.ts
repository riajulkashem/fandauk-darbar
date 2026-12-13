import type { Locale } from '@/i18n/routing';

export type PrayerName =
  | 'fajr'
  | 'sunrise'
  | 'dhuhr'
  | 'asr'
  | 'maghrib'
  | 'isha';

export interface PrayerTime {
  name: PrayerName;
  /** Display string for now, e.g. "05:12 AM". Real formatting lands in M4. */
  timeLabel: string;
}

export interface PrayerDay {
  district: Record<Locale, string>;
  gregorianLabel: Record<Locale, string>;
  hijriLabel: Record<Locale, string>;
  times: PrayerTime[];
  nextPrayer: PrayerName;
}
