import type { PrayerDay } from './types';

/**
 * Sample prayer data for the UI phase (M1/M4). Phase 3 replaces this body
 * with a backend fetch — callers (PrayerStrip, prayer pages) do not change.
 * Times/date labels are placeholders pending the Darbar's method/district
 * confirmation (website-plan §10 [VERIFY]).
 */
export async function getTodayPrayers(): Promise<PrayerDay> {
  return {
    district: { bn: 'ঢাকা জেলা', en: 'Dhaka District' },
    gregorianLabel: { bn: '১৩ ডিসেম্বর ২০২৬', en: '13 December 2026' },
    hijriLabel: { bn: '৩ রজব ১৪৪৮', en: '3 Rajab 1448' },
    nextPrayer: 'dhuhr',
    times: [
      { name: 'fajr', timeLabel: '5:12 AM' },
      { name: 'sunrise', timeLabel: '6:31 AM' },
      { name: 'dhuhr', timeLabel: '11:54 AM' },
      { name: 'asr', timeLabel: '2:54 PM' },
      { name: 'maghrib', timeLabel: '5:15 PM' },
      { name: 'isha', timeLabel: '6:34 PM' },
    ],
  };
}
