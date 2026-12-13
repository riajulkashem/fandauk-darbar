import type { Locale } from '@/i18n/routing';

/**
 * The one formatting module (final plan §2/§8 — DRY).
 * Intl with bn-BD / en-GB, BDT, Asia/Dhaka. Bangla UI gets Bangla digits;
 * English gets Latin. No ad-hoc toLocaleString anywhere else.
 */

const TIME_ZONE = 'Asia/Dhaka';

function intlLocale(locale: Locale): string {
  return locale === 'bn' ? 'bn-BD' : 'en-GB';
}

/** e.g. bn: "১৩ ডিসেম্বর ২০২৬" · en: "13 December 2026" */
export function formatDate(locale: Locale, date: Date): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: TIME_ZONE,
  }).format(date);
}

/** Bangla (Bengali) calendar date, e.g. "২৮ পৌষ ১৪৩৩". bn only. */
export function formatBengaliDate(date: Date): string {
  return new Intl.DateTimeFormat('bn-BD-u-ca-bengali', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: TIME_ZONE,
  }).format(date);
}

/** Hijri (Umm al-Qura) date label, e.g. "3 Rajab 1448". */
export function formatHijriDate(locale: Locale, date: Date): string {
  return new Intl.DateTimeFormat(`${intlLocale(locale)}-u-ca-islamic-umalqura`, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: TIME_ZONE,
  }).format(date);
}

/** 12-hour time, e.g. bn: "৫:১২ AM" · en: "5:12 AM". Tabular via CSS. */
export function formatTime(locale: Locale, date: Date): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: TIME_ZONE,
  }).format(date);
}

/** BDT amount, e.g. bn: "৫,০০০" · en: "5,000" (currency symbol added by UI). */
export function formatMoney(locale: Locale, amount: number): string {
  return new Intl.NumberFormat(intlLocale(locale), {
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(locale: Locale, value: number): string {
  return new Intl.NumberFormat(intlLocale(locale)).format(value);
}

export interface DateParts {
  weekday: string;
  day: string;
  month: string;
  year: string;
}

/** Split a date into localized parts for ticket-style date blocks. */
export function dateParts(locale: Locale, date: Date): DateParts {
  const parts = new Intl.DateTimeFormat(intlLocale(locale), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: TIME_ZONE,
  }).formatToParts(date);
  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? '';
  return {
    weekday: get('weekday'),
    day: get('day'),
    month: get('month'),
    year: get('year'),
  };
}

/** Month + year heading, e.g. bn: "ডিসেম্বর ২০২৬" · en: "December 2026". */
export function formatMonthYear(locale: Locale, date: Date): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    month: 'long',
    year: 'numeric',
    timeZone: TIME_ZONE,
  }).format(date);
}
