import type { DonationPurposeId } from './types';
import { METHODS, type FUNDS } from '@/lib/template-data';
import type { Locale } from '@/i18n/routing';

/** Template fund key (FUNDS in template-data) ↔ Next.js purpose id. */
export type FundKey = keyof typeof FUNDS;

export const FUND_TO_PURPOSE: Record<FundKey, DonationPurposeId> = {
  yatim: 'orphanage',
  madrasah: 'alia',
  medical: 'general',
  mahfil: 'mahfil',
};

export const PURPOSE_TO_FUND: Record<DonationPurposeId, FundKey> = {
  orphanage: 'yatim',
  hafizi: 'madrasah',
  alia: 'madrasah',
  complex: 'madrasah',
  mahfil: 'mahfil',
  general: 'medical',
  safar: 'mahfil',
};

/** Raw channel codes/method ids → the brand label users see in both locales. */
export function methodLabel(raw: string | undefined): string {
  if (!raw) return '—';
  const hit = METHODS.find((m) =>
    raw.toLowerCase().includes(m.id.split(' ')[0].toLowerCase()),
  );
  return hit ? hit.id : raw;
}

/** Raw order status ('success'/'Verified'/…) → localized label. */
export function statusLabel(raw: string, locale: Locale): string {
  const s = raw.toLowerCase();
  if (s.includes('verif') || s === 'success')
    return locale === 'bn' ? 'যাচাইকৃত' : 'Verified';
  if (s.includes('pend')) return locale === 'bn' ? 'অপেক্ষমাণ' : 'Pending';
  if (s.includes('fail')) return locale === 'bn' ? 'ব্যর্থ' : 'Failed';
  if (s.includes('cancel')) return locale === 'bn' ? 'বাতিল' : 'Cancelled';
  return raw;
}
