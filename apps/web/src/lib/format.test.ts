import { describe, expect, it } from 'vitest';
import {
  dateParts,
  formatDate,
  formatHijriDate,
  formatMoney,
  formatTime,
} from './format';

const DATE = new Date('2026-12-13T12:00:00+06:00');

describe('formatDate', () => {
  it('renders Bangla digits + month name for bn', () => {
    const out = formatDate('bn', DATE);
    expect(out).toContain('২০২৬');
    expect(out).toContain('ডিসেম্বর');
  });

  it('renders Latin for en', () => {
    expect(formatDate('en', DATE)).toContain('December 2026');
  });
});

describe('formatHijriDate', () => {
  it('renders Umm al-Qura year in both locales', () => {
    expect(formatHijriDate('bn', DATE)).toContain('১৪৪৮');
    expect(formatHijriDate('en', DATE)).toContain('1448');
  });
});

describe('formatMoney', () => {
  it('uses Bangla digits for bn', () => {
    expect(formatMoney('bn', 5000)).toBe('৫,০০০');
    expect(formatMoney('en', 5000)).toBe('5,000');
  });
});

describe('formatTime + dateParts', () => {
  it('formats 12-hour time in Asia/Dhaka', () => {
    expect(formatTime('en', new Date('2026-12-13T00:08:00Z'))).toContain('6:08');
  });

  it('splits date parts', () => {
    const parts = dateParts('en', DATE);
    expect(parts.day).toBe('13');
    expect(parts.year).toBe('2026');
    expect(parts.month).toBeTruthy();
    expect(parts.weekday).toBeTruthy();
  });
});
