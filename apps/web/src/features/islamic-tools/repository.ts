import { formatDate, formatHijriDate } from '@/lib/format';
import {
  getDistricts,
  getDuaCategories,
  getPrayerSettings,
  getTasbihDhikrs,
} from './mock';
import {
  calculateTimes,
  isRamadan,
  parseISODate,
  pickNextPrayer,
  toPrayerTimes,
  todayDhakaISO,
} from './prayer';
import type {
  DistrictOption,
  DuaCategory,
  PrayerDay,
  PrayerSettings,
  TasbihDhikr,
} from './types';

/**
 * Data seam (final plan §7): pages import this repository, never mock.ts.
 * Prayer times are computed here (adhan) so Server Components and the
 * client tools share one implementation; phase 3 may move settings to
 * the API without touching callers.
 */
export interface PrayerRepository {
  today(districtId?: string): Promise<PrayerDay>;
  districts(): Promise<DistrictOption[]>;
  settings(): Promise<PrayerSettings>;
  dhikrs(): Promise<TasbihDhikr[]>;
  duas(): Promise<DuaCategory[]>;
}

const DEFAULT_DISTRICT = 'brahmanbaria';

export const prayerRepository: PrayerRepository = {
  async today(districtId = DEFAULT_DISTRICT): Promise<PrayerDay> {
    const [districts, settings] = await Promise.all([
      getDistricts(),
      getPrayerSettings(),
    ]);
    const district =
      districts.find((d) => d.id === districtId) ?? districts[0];
    const todayISO = todayDhakaISO();
    const date = parseISODate(todayISO);
    const timed = calculateTimes(district, date);
    const hijriDate = new Date(
      date.getTime() + settings.hijriOffsetDays * 86_400_000,
    );
    return {
      district: district.name,
      gregorianLabel: {
        bn: formatDate('bn', date),
        en: formatDate('en', date),
      },
      hijriLabel: {
        bn: formatHijriDate('bn', hijriDate),
        en: formatHijriDate('en', hijriDate),
      },
      times: toPrayerTimes(timed),
      nextPrayer: pickNextPrayer(timed, new Date()),
      isRamadan: isRamadan(date, settings.hijriOffsetDays),
    };
  },
  districts: getDistricts,
  settings: getPrayerSettings,
  dhikrs: getTasbihDhikrs,
  duas: getDuaCategories,
};
