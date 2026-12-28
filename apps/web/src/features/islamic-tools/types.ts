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
  /** ISO timestamp; display formatting goes through lib/format. */
  dateISO: string;
}

/** UI-ready prayer day (labels pre-localized for both locales). */
export interface PrayerDay {
  district: Record<Locale, string>;
  gregorianLabel: Record<Locale, string>;
  hijriLabel: Record<Locale, string>;
  times: PrayerTime[];
  nextPrayer: PrayerName;
  isRamadan: boolean;
}

export interface DistrictOption {
  id: string;
  name: Record<Locale, string>;
  latitude: number;
  longitude: number;
}

export interface NisabRates {
  /** Null until an admin publishes a NisabRate row — never invented. */
  goldPerGram: number | null;
  silverPerGram: number | null;
  updatedOnISO: string | null;
  /** Sample rates until confirmed — render VerifyTag in UI. */
  verify: boolean;
}

/** Admin-configurable tool settings (mock now, API later — plan §6). */
export interface PrayerSettings {
  methodLabel: Record<Locale, string>;
  methodCode?: 'KARACHI' | 'MUSLIM_WORLD_LEAGUE' | 'EGYPTIAN' | 'UMM_AL_QURA' | 'ISNA';
  madhab?: 'HANAFI' | 'SHAFI';
  hijriOffsetDays: number;
  nisab: NisabRates;
}

export interface TasbihDhikr {
  id: string;
  arabic: string;
  name: Record<Locale, string>;
  verify: boolean;
}

export interface DuaItem {
  id: string;
  arabic: string;
  translation: Record<Locale, string>;
  transliteration?: string;
  source?: string;
}

export interface DuaCategory {
  id: string;
  title: Record<Locale, string>;
  items: DuaItem[];
}
