import type { DonationPurposeId } from './types';
import type { FUNDS } from '@/lib/template-data';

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
};
