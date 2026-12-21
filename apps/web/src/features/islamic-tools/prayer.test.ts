import { describe, expect, it } from 'vitest';
import {
  ALADHAN_METHOD_MAP,
  aladhanSchoolNumber,
  calculateTimes,
  getQiblaBearing,
  isRamadan,
  parseISODate,
  pickNextPrayer,
  resolveCalculationParams,
} from './prayer';
import type { DistrictOption } from './types';

const BRAHMANBARIA: DistrictOption = {
  id: 'brahmanbaria',
  name: { bn: 'ব্রাহ্মণবাড়িয়া', en: 'Brahmanbaria' },
  latitude: 23.9608,
  longitude: 91.1114,
};

describe('calculateTimes (adhan Karachi/Hanafi)', () => {
  const times = calculateTimes(BRAHMANBARIA, parseISODate('2026-12-13'));
  const byName = Object.fromEntries(times.map((t) => [t.name, t.date]));

  it('returns all six prayers in order', () => {
    expect(times.map((t) => t.name)).toEqual([
      'fajr',
      'sunrise',
      'dhuhr',
      'asr',
      'maghrib',
      'isha',
    ]);
    const stamps = times.map((t) => t.date.getTime());
    expect([...stamps].sort((a, b) => a - b)).toEqual(stamps);
  });

  it('places Fajr at about 5 AM Dhaka time in December', () => {
    const hour = Number(
      new Intl.DateTimeFormat('en-GB', {
        hour: 'numeric',
        hour12: false,
        timeZone: 'Asia/Dhaka',
      }).format(byName.fajr),
    );
    expect(hour).toBe(5);
  });
});

describe('pickNextPrayer', () => {
  const times = calculateTimes(BRAHMANBARIA, parseISODate('2026-12-13'));
  const at = (iso: string) => new Date(iso);

  it('before Fajr -> fajr', () => {
    expect(pickNextPrayer(times, at('2026-12-13T00:00:00+06:00'))).toBe('fajr');
  });

  it('midday -> asr (after dhuhr, Hanafi)', () => {
    expect(pickNextPrayer(times, at('2026-12-13T13:00:00+06:00'))).toBe('asr');
  });

  it('after Isha -> next fajr', () => {
    expect(pickNextPrayer(times, at('2026-12-13T22:00:00+06:00'))).toBe('fajr');
  });
});

describe('getQiblaBearing + isRamadan', () => {
  it('bearing from Brahmanbaria points west-northwest (~277°)', () => {
    const bearing = getQiblaBearing(BRAHMANBARIA);
    expect(bearing).toBeGreaterThan(270);
    expect(bearing).toBeLessThan(285);
  });

  it('detects Ramadan via Umm al-Qura month 9', () => {
    expect(isRamadan(parseISODate('2026-03-01'))).toBe(true);
    expect(isRamadan(parseISODate('2026-12-13'))).toBe(false);
  });
});

describe('resolveCalculationParams', () => {
  it('defaults to Karachi/Hanafi and maps Shafi/UmmAlQura', () => {
    const def = resolveCalculationParams();
    expect(def.madhab).toBe('hanafi');
    const custom = resolveCalculationParams('UMM_AL_QURA', 'SHAFI');
    expect(custom.madhab).toBe('shafi');
  });

  it('changing method or madhab changes computed times', () => {
    const date = parseISODate('2026-12-13');
    const karachiHanafi = Object.fromEntries(
      calculateTimes(BRAHMANBARIA, date, 'KARACHI', 'HANAFI').map((t) => [t.name, t.date.getTime()]),
    );
    const isnaShafi = Object.fromEntries(
      calculateTimes(BRAHMANBARIA, date, 'ISNA', 'SHAFI').map((t) => [t.name, t.date.getTime()]),
    );
    expect(karachiHanafi.fajr).not.toBe(isnaShafi.fajr);
    expect(karachiHanafi.asr).not.toBe(isnaShafi.asr);
    expect(ALADHAN_METHOD_MAP.KARACHI).toBe(1);
    expect(ALADHAN_METHOD_MAP.ISNA).toBe(2);
    expect(aladhanSchoolNumber('HANAFI')).toBe(1);
    expect(aladhanSchoolNumber('SHAFI')).toBe(0);
  });
});
