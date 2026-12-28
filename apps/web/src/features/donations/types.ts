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
  /** Gateway label stored on the order (always 'shurjoPay'; legacy
   *  orders may carry older template labels such as 'bKash Merchant'). */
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
  /** False until real details are saved — consumers must hide the
   *  bank section rather than show placeholder values. */
  configured?: boolean;
}

/** Canonical purpose ids (validate CMS fund cards against these). */
export const DONATION_PURPOSE_IDS: readonly DonationPurposeId[] = [
  'orphanage',
  'hafizi',
  'alia',
  'complex',
  'mahfil',
  'safar',
  'general',
];

/** Visual key for a fund card (drives the icon + tone classes). */
export type DonateFundArt = 'heart' | 'book' | 'med' | 'users';

/** One fund card in the donate section (backend `donate_section`
 *  setting). `goal` is an editorial figure — raised amounts always
 *  come from public-totals, never from this doc. */
export interface DonateFundCard {
  /** Donation purpose this card posts to. */
  purpose: DonationPurposeId;
  /** public-totals fund code used to match raised figures. */
  fundCode: string;
  name: Record<Locale, string>;
  desc: Record<Locale, string>;
  /** Editorial goal (৳) — the progress denominator. */
  goal: number;
  art: DonateFundArt;
  /** Mock-demo figures only; API docs never carry this (the
   *  repository normalizer strips it on read). */
  raised?: number;
}

/** Payment method chip (backend `donate_section` setting). */
export interface DonatePaymentMethod {
  /** Channel id shown on chips and stored as the order method. */
  id: string;
  /** Chip brand dot colour (hex). */
  dot: string;
  /** Account number (shown on the demo gateway's official-account card). */
  acct: string;
  /** Small label under the account number. */
  label: Record<Locale, string>;
}

/** Donate section document (backend `donate_section` setting —
 *  heading, fund cards, payment chips). Optional at the API
 *  boundary; the repository normalizes and falls back to the
 *  template defaults until first saved. */
export interface DonateSectionContent {
  heading: Record<Locale, string>;
  funds: DonateFundCard[];
  methods: DonatePaymentMethod[];
}

/** Public totals endpoint shape (`publish_totals` gated). */
export interface PublicTotals {
  publishTotals: boolean;
  funds: Array<{
    fund: string;
    income: string;
    expense: string;
    balance: string;
  }>;
}
