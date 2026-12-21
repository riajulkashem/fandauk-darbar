import { apiJson, asList, withApiFallback } from '@/lib/api';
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

const districts = (): Promise<DistrictOption[]> =>
  withApiFallback(async () => {
    const data = await apiJson<unknown>('/api/v1/islamic-tools/districts/');
    return asList<DistrictOption>(data);
  }, getDistricts);

const settings = (): Promise<PrayerSettings> =>
  withApiFallback(
    () => apiJson<PrayerSettings>('/api/v1/islamic-tools/settings/'),
    getPrayerSettings,
  );

const dhikrs = (): Promise<TasbihDhikr[]> =>
  withApiFallback(async () => {
    const data = await apiJson<unknown>('/api/v1/islamic-tools/dhikrs/');
    return asList<TasbihDhikr>(data);
  }, getTasbihDhikrs);

const duas = (): Promise<DuaCategory[]> =>
  withApiFallback(async () => {
    const data = await apiJson<unknown>('/api/v1/islamic-tools/duas/');
    return asList<DuaCategory>(data);
  }, getDuaCategories);

export const prayerRepository: PrayerRepository = {
  async today(districtId = DEFAULT_DISTRICT): Promise<PrayerDay> {
    const [districtList, settingsData] = await Promise.all([
      districts(),
      settings(),
    ]);
    const prayerSettings = settingsData;
    const district =
      districtList.find((d) => d.id === districtId) ?? districtList[0];
    const todayISO = todayDhakaISO();
    const date = parseISODate(todayISO);
    const timed = calculateTimes(
      district,
      date,
      prayerSettings.methodCode ?? 'KARACHI',
      prayerSettings.madhab ?? 'HANAFI',
    );
    const hijriDate = new Date(
      date.getTime() + prayerSettings.hijriOffsetDays * 86_400_000,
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
      isRamadan: isRamadan(date, prayerSettings.hijriOffsetDays),
    };
  },
  districts,
  settings,
  dhikrs,
  duas,
};
