import type { Locale } from '@/i18n/routing';
import { formatHijriDate } from '@/lib/format';
import { addDaysISO, parseISODate } from './prayer';

/**
 * Hijri month grid (final plan §6): Intl islamic-umalqura calendar plus a
 * day offset from settings for local moon sighting. Pure functions.
 */

export interface HijriParts {
  day: number;
  month: number;
  year: number;
}

/** Numeric Hijri parts for a Gregorian date, shifted by the local offset. */
export function hijriParts(date: Date, offsetDays = 0): HijriParts {
  const shifted = new Date(date.getTime() + offsetDays * 86_400_000);
  const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    timeZone: 'Asia/Dhaka',
  }).formatToParts(shifted);
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { day: get('day'), month: get('month'), year: get('year') };
}

export interface HijriCell {
  dateISO: string;
  gregorianDay: number;
  hijriDay: number;
  inMonth: boolean;
  isToday: boolean;
}

export interface HijriMonthGrid {
  title: string;
  monthStartISO: string;
  weekdayLabels: string[];
  weeks: HijriCell[][];
}

export function getHijriMonthGrid(
  anchorISO: string,
  offsetDays: number,
  locale: Locale,
  todayISO: string,
): HijriMonthGrid {
  const anchor = parseISODate(anchorISO);
  const target = hijriParts(anchor, offsetDays);

  // Walk back to the first day of this Hijri month.
  let monthStartISO = anchorISO;
  for (let i = 0; i < 40; i++) {
    const parts = hijriParts(parseISODate(monthStartISO), offsetDays);
    if (parts.month !== target.month || parts.year !== target.year) break;
    monthStartISO = addDaysISO(monthStartISO, -1);
  }
  monthStartISO = addDaysISO(monthStartISO, 1);

  // Sunday-start weeks (2026-12-13 is a Sunday — verified anchor).
  const weekdayLabels = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(locale === 'bn' ? 'bn-BD' : 'en-GB', {
      weekday: 'short',
      timeZone: 'Asia/Dhaka',
    }).format(parseISODate(addDaysISO('2026-12-13', i))),
  );

  const startWeekday = parseISODate(monthStartISO).getUTCDay();
  const gridStartISO = addDaysISO(monthStartISO, -startWeekday);

  const cells: HijriCell[] = Array.from({ length: 42 }, (_, i) => {
    const dateISO = addDaysISO(gridStartISO, i);
    const parts = hijriParts(parseISODate(dateISO), offsetDays);
    return {
      dateISO,
      gregorianDay: Number(dateISO.slice(8, 10)),
      hijriDay: parts.day,
      inMonth: parts.month === target.month && parts.year === target.year,
      isToday: dateISO === todayISO,
    };
  });

  const weeks: HijriCell[][] = [];
  for (let w = 0; w < 6; w++) weeks.push(cells.slice(w * 7, w * 7 + 7));

  const shiftedStart = new Date(
    parseISODate(monthStartISO).getTime() + offsetDays * 86_400_000,
  );

  return {
    title: formatHijriDate(locale, shiftedStart),
    monthStartISO,
    weekdayLabels,
    weeks,
  };
}
