import type {
  DistrictOption,
  DuaCategory,
  PrayerSettings,
  TasbihDhikr,
} from './types';

/**
 * Settings-shaped sample data (UI phase). Phase 3 replaces bodies with
 * API fetches. District coordinates, nisab rates and the Hijri offset are
 * placeholders pending Darbar confirmation (final plan §12 [VERIFY]).
 * Duas are intentionally empty until scholars approve a source (D8).
 */

export async function getDistricts(): Promise<DistrictOption[]> {
  return [
    { id: 'brahmanbaria', name: { bn: 'ব্রাহ্মণবাড়িয়া', en: 'Brahmanbaria' }, latitude: 23.9608, longitude: 91.1114 },
    { id: 'dhaka', name: { bn: 'ঢাকা', en: 'Dhaka' }, latitude: 23.8103, longitude: 90.4125 },
    { id: 'cumilla', name: { bn: 'কুমিল্লা', en: 'Cumilla' }, latitude: 23.4607, longitude: 91.1809 },
    { id: 'chattogram', name: { bn: 'চট্টগ্রাম', en: 'Chattogram' }, latitude: 22.3569, longitude: 91.7832 },
    { id: 'sylhet', name: { bn: 'সিলেট', en: 'Sylhet' }, latitude: 24.8949, longitude: 91.8687 },
    { id: 'rajshahi', name: { bn: 'রাজশাহী', en: 'Rajshahi' }, latitude: 24.3745, longitude: 88.6042 },
    { id: 'khulna', name: { bn: 'খুলনা', en: 'Khulna' }, latitude: 22.8456, longitude: 89.5403 },
    { id: 'barishal', name: { bn: 'বরিশাল', en: 'Barishal' }, latitude: 22.701, longitude: 90.3532 },
    { id: 'rangpur', name: { bn: 'রংপুর', en: 'Rangpur' }, latitude: 25.7439, longitude: 89.2752 },
    { id: 'mymensingh', name: { bn: 'ময়মনসিংহ', en: 'Mymensingh' }, latitude: 24.7471, longitude: 90.4203 },
  ];
}

export async function getPrayerSettings(): Promise<PrayerSettings> {
  return {
    methodLabel: {
      bn: 'করাচি পদ্ধতি (হানাফি আসর)',
      en: 'Karachi method (Hanafi Asr)',
    },
    // Parity with the API payload shape (apps/api islamic_tools views).
    methodCode: 'KARACHI',
    madhab: 'HANAFI',
    hijriOffsetDays: 0,
    nisab: {
      goldPerGram: 14500,
      silverPerGram: 170,
      updatedOnISO: '2026-12-01',
      verify: true,
    },
  };
}

export async function getTasbihDhikrs(): Promise<TasbihDhikr[]> {
  return [
    {
      id: 'subhanallah',
      arabic: 'سُبْحَانَ ٱللَّه',
      name: { bn: 'সুবহানাল্লাহ', en: 'SubhanAllah' },
      verify: true,
    },
    {
      id: 'alhamdulillah',
      arabic: 'ٱلْحَمْدُ لِلَّه',
      name: { bn: 'আলহামদুলিল্লাহ', en: 'Alhamdulillah' },
      verify: true,
    },
    {
      id: 'allahu-akbar',
      arabic: 'ٱللَّهُ أَكْبَر',
      name: { bn: 'আল্লাহু আকবার', en: 'Allahu Akbar' },
      verify: true,
    },
  ];
}

/** Empty until the Darbar approves a dua source (D8) — never invented. */
export async function getDuaCategories(): Promise<DuaCategory[]> {
  return [];
}
