import type { Locale } from '@/i18n/routing';

/**
 * Donation purposes (final plan §5.6 — six, with the madrasas separate).
 * Labels live in messages under donations.purposes.
 */
export type DonationPurposeId =
  | 'orphanage'
  | 'hafizi'
  | 'alia'
  | 'complex'
  | 'mahfil'
  | 'safar'
  | 'general';

/**
 * Payment lifecycle (mock of the backend shape, §5.6):
 * pending until the gateway outcome is set; `success` only ever comes
 * from verifyPayment reading the stored order — never from the URL.
 */
export type PaymentStatus = 'pending' | 'success' | 'failed' | 'cancelled';

export interface PaymentOrder {
  id: string;
  purpose: DonationPurposeId;
  amount: number;
  /** Template payment-method label (e.g. 'bKash Merchant'). */
  method?: string;
  anonymous: boolean;
  donorName?: string;
  mobile?: string;
  email?: string;
  status: PaymentStatus;
  receiptNo?: string;
  createdAtISO: string;
}

export interface CreatePaymentInput {
  purpose: DonationPurposeId;
  projectCode?: string;
  tripCode?: string;
  institutionSlug?: string;
  amount: number;
  method?: string;
  anonymous: boolean;
  name?: string;
  mobile?: string;
  email?: string;
}

export interface BankDetails {
  bankName: Record<Locale, string>;
  accountName: Record<Locale, string>;
  accountNo: string;
  branch: Record<Locale, string>;
  /** All values are placeholders until the Darbar confirms them. */
  verify: boolean;
}
