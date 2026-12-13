import { getTodayPrayers } from './mock';
import type { PrayerDay } from './types';

/** Data seam (final plan §7): pages import this repository, never mock.ts. */
export interface PrayerRepository {
  today(): Promise<PrayerDay>;
}

export const prayerRepository: PrayerRepository = {
  today: getTodayPrayers,
};
