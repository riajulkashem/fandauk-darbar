import {
  CalculationMethod,
  Coordinates,
  Madhab,
  PrayerTimes,
  Qibla,
} from 'adhan';
import type { DistrictOption, PrayerName, PrayerTime } from './types';

/**
 * Prayer-time calculations (final plan §6/D7): adhan library,
 * Karachi method + Hanafi Asr defaults. Pure functions — unit-tested.
 * Admin-configurable method arrives via settings in a later phase.
 */

export type TimedPrayer = { name: PrayerName; date: Date };

export type CalculationMethodCode =
  | 'KARACHI'
  | 'MUSLIM_WORLD_LEAGUE'
  | 'EGYPTIAN'
  | 'UMM_AL_QURA'
  | 'ISNA';

export type MadhabCode = 'HANAFI' | 'SHAFI';

export const ALADHAN_METHOD_MAP: Record<CalculationMethodCode, number> = {
  KARACHI: 1,
  ISNA: 2,
  MUSLIM_WORLD_LEAGUE: 3,
  UMM_AL_QURA: 4,
  EGYPTIAN: 5,
};

export function aladhanSchoolNumber(madhab: MadhabCode = 'HANAFI'): number {
  return madhab === 'SHAFI' ? 0 : 1;
}

export function resolveCalculationParams(
  methodCode: CalculationMethodCode = 'KARACHI',
  madhab: MadhabCode = 'HANAFI',
) {
  const map = {
    KARACHI: CalculationMethod.Karachi,
    MUSLIM_WORLD_LEAGUE: CalculationMethod.MuslimWorldLeague,
    EGYPTIAN: CalculationMethod.Egyptian,
    UMM_AL_QURA: CalculationMethod.UmmAlQura,
    ISNA: CalculationMethod.NorthAmerica,
  };
  const params = (map[methodCode] ?? CalculationMethod.Karachi)();
  params.madhab = madhab === 'SHAFI' ? Madhab.Shafi : Madhab.Hanafi;
  return params;
}

export function calculateTimes(
  district: DistrictOption,
  date: Date,
  methodCode: CalculationMethodCode = 'KARACHI',
  madhab: MadhabCode = 'HANAFI',
): TimedPrayer[] {
  const coordinates = new Coordinates(district.latitude, district.longitude);
  const parameters = resolveCalculationParams(methodCode, madhab);
  const times = new PrayerTimes(coordinates, date, parameters);
  return [
    { name: 'fajr', date: times.fajr },
    { name: 'sunrise', date: times.sunrise },
    { name: 'dhuhr', date: times.dhuhr },
    { name: 'asr', date: times.asr },
    { name: 'maghrib', date: times.maghrib },
    { name: 'isha', date: times.isha },
  ];
}

/** First prayer strictly after `now`; after Isha the next is tomorrow's Fajr. */
export function pickNextPrayer(times: TimedPrayer[], now: Date): PrayerName {
  const next = times.find((t) => t.date.getTime() > now.getTime());
  return next ? next.name : 'fajr';
}

export function getQiblaBearing(district: DistrictOption): number {
  return Qibla(new Coordinates(district.latitude, district.longitude));
}

/** Parse YYYY-MM-DD as midday Asia/Dhaka (+06:00) to avoid TZ day shifts. */
export function parseISODate(iso: string): Date {
  return new Date(`${iso}T12:00:00+06:00`);
}

export function addDaysISO(iso: string, days: number): string {
  const date = parseISODate(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Today's date in Asia/Dhaka as YYYY-MM-DD. */
export function todayDhakaISO(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** True when the (offset-adjusted) Hijri month is Ramadan (month 9). */
export function isRamadan(date: Date, offsetDays = 0): boolean {
  const shifted = new Date(date.getTime() + offsetDays * 86_400_000);
  const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
    month: 'numeric',
    timeZone: 'Asia/Dhaka',
  }).formatToParts(shifted);
  return parts.find((p) => p.type === 'month')?.value === '9';
}

export function toPrayerTimes(timed: TimedPrayer[]): PrayerTime[] {
  return timed.map((t) => ({ name: t.name, dateISO: t.date.toISOString() }));
}
