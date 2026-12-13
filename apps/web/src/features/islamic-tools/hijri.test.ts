import { describe, expect, it } from 'vitest';
import { getHijriMonthGrid, hijriParts } from './hijri';
import { parseISODate } from './prayer';

describe('hijriParts', () => {
  it('reads Rajab 1448 for 2026-12-13 (Umm al-Qura)', () => {
    const parts = hijriParts(parseISODate('2026-12-13'));
    expect(parts.month).toBe(7);
    expect(parts.year).toBe(1448);
    expect(parts.day).toBeGreaterThanOrEqual(1);
  });

  it('applies the local moon-sighting offset', () => {
    const base = hijriParts(parseISODate('2026-12-13'), 0);
    const shifted = hijriParts(parseISODate('2026-12-13'), 1);
    expect(shifted.day).toBe(base.day + 1);
  });
});

describe('getHijriMonthGrid', () => {
  const grid = getHijriMonthGrid('2026-12-13', 0, 'en', '2026-12-13');

  it('returns 6 weeks x 7 cells with weekday labels', () => {
    expect(grid.weeks).toHaveLength(6);
    expect(grid.weeks.every((w) => w.length === 7)).toBe(true);
    expect(grid.weekdayLabels).toHaveLength(7);
  });

  it('starts the month at hijri day 1 and marks today', () => {
    const flat = grid.weeks.flat();
    const inMonth = flat.filter((c) => c.inMonth);
    expect(inMonth[0].hijriDay).toBe(1);
    expect(flat.some((c) => c.isToday && c.dateISO === '2026-12-13')).toBe(true);
    expect(grid.monthStartISO).toBe(inMonth[0].dateISO);
  });

  it('titles the month with the Hijri year', () => {
    expect(grid.title).toContain('1448');
  });
});
