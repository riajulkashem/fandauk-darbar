import type { Locale } from '@/i18n/routing';
import { hijriParts } from '@/features/islamic-tools/hijri';

/**
 * Template formatting helpers — ports of the template's bnD/num/money/
 * fmtDate (reference-template.html) so grouped Bengali digits match the
 * template exactly (en-US grouping, Bengali digits) instead of Intl's.
 */
export const MBN = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];
export const MEN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
export const HMBN = [
  'মুহররম',
  'সফর',
  'রবিউল আউয়াল',
  'রবিউস সানি',
  'জুমাদাল উলা',
  'জুমাদাস সানি',
  'রজব',
  'শাবান',
  'রমজান',
  'শাওয়াল',
  'জিলকদ',
  'জিলহজ',
];
export const HMEN = [
  'Muharram',
  'Safar',
  "Rabi' al-Awwal",
  "Rabi' al-Thani",
  'Jumada al-Ula',
  'Jumada al-Thani',
  'Rajab',
  "Sha'ban",
  'Ramadan',
  'Shawwal',
  "Dhul-Qa'dah",
  'Dhul-Hijjah',
];

export const WBN = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];
export const WEN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function bnD(s: string | number): string {
  return String(s).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
}

export function tNum(locale: Locale, n: number): string {
  const s = Number(n).toLocaleString('en-US');
  return locale === 'bn' ? bnD(s) : s;
}

export function tMoney(locale: Locale, n: number): string {
  return '৳' + tNum(locale, n);
}

/** Template fmtDate: "১৩ ডিসেম্বর ২০২৬" / "13 Dec 2026" from an ISO date. */
export function tFmtDate(locale: Locale, iso: string): string {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00`);
  return locale === 'bn'
    ? `${bnD(d.getDate())} ${MBN[d.getMonth()]} ${bnD(d.getFullYear())}`
    : `${d.getDate()} ${MEN[d.getMonth()]} ${d.getFullYear()}`;
}

export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Template hijriOf label parts (Umm al-Qura via Intl, same as template). */
export function tHijri(date: Date): { d: number; m: number; y: number } {
  const p = hijriParts(date);
  return { d: p.day, m: p.month, y: p.year };
}

export function tHijriLabel(locale: Locale, date: Date): string {
  const hj = tHijri(date);
  return locale === 'bn'
    ? `${bnD(hj.d)} ${HMBN[hj.m - 1]} ${bnD(hj.y)} হিজরি`
    : `${hj.d} ${HMEN[hj.m - 1]} ${hj.y} AH`;
}

/** Template fmtTime(h): {hm, per} from a decimal hour. */
export function tFmtTime(
  locale: Locale,
  h: number,
): { hm: string; per: string } {
  const H = Math.floor(h);
  let M = Math.round((h - H) * 60);
  let HH = H;
  if (M === 60) {
    M = 0;
    HH = (HH + 1) % 24;
  }
  const ap = HH < 12 ? 'AM' : 'PM';
  let h12 = HH % 12;
  if (h12 === 0) h12 = 12;
  const hm = `${h12}:${String(M).padStart(2, '0')}`;
  const per =
    locale === 'bn'
      ? HH < 5
        ? 'রাত'
        : HH < 6.5
          ? 'ভোর'
          : HH < 12
            ? 'সকাল'
            : HH < 15
              ? 'দুপুর'
              : HH < 17
                ? 'বিকাল'
                : HH < 19
                  ? 'সন্ধ্যা'
                  : 'রাত'
      : ap;
  return { hm: locale === 'bn' ? bnD(hm) : hm, per };
}

/** Template dispCls(): BN display face in Bangla, Cinzel in English. */
export function dispCls(locale: Locale): string {
  return locale === 'bn' ? 'font-bnD' : 'font-enD';
}

/** Template L(): pick active language from a {bn,en} (or plain string).
 *  Tolerates missing/partial values (empty DB API payloads) — returns ''. */
export function loc(
  value: string | { bn?: string; en?: string } | null | undefined,
  locale: Locale,
): string {
  if (typeof value === 'string') return value;
  if (!value) return '';
  return value[locale] ?? value.bn ?? value.en ?? '';
}
