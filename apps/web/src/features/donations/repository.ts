import { API_ENABLED, apiJson, withApiFallback } from '@/lib/api';
import {
  createMockPayment,
  getBankDetails,
  getDonationPurposes,
  setMockPaymentOutcome,
  verifyMockPayment,
} from './mock';
import type {
  BankDetails,
  CreatePaymentInput,
  DonationPurposeId,
  PaymentOrder,
  PaymentStatus,
  PublicTotals,
} from './types';

/**
 * Data seam. API mode (NEXT_PUBLIC_USE_API=1): createPayment POSTs to
 * Django (donation stays pending server-side), verifyPayment reads the
 * server record by transaction ref — status never comes from the URL.
 * The dev mock gateway completes via the server's mock provider, which
 * re-verifies, issues the receipt and posts the ledger entry.
 * Mock mode (default) keeps the localStorage flow exactly as before.
 */
export interface DonationRepository {
  purposes(): Promise<DonationPurposeId[]>;
  bankDetails(): Promise<BankDetails>;
  /** Public fund totals (publish_totals gated) — fund-card progress source. */
  publicTotals(): Promise<PublicTotals>;
  createPayment(
    input: CreatePaymentInput,
  ): Promise<{ orderId: string; checkoutUrl?: string }>;
  verifyPayment(orderId: string): Promise<PaymentOrder | null>;
  setOutcome(
    orderId: string,
    outcome: Exclude<PaymentStatus, 'pending'>,
  ): Promise<void>;
}

interface ApiDonation {
  id: number;
  donor_name_en: string;
  anonymous: boolean;
  mobile: string;
  email: string;
  purpose: DonationPurposeId;
  amount: string;
  channel_code: string;
  status: string;
  transaction_ref: string;
  receipt_no: string | null;
  created_at: string;
}

function mapOrder(d: ApiDonation): PaymentOrder {
  return {
    id: d.transaction_ref,
    purpose: d.purpose,
    amount: Number(d.amount),
    method: d.channel_code || undefined,
    anonymous: d.anonymous,
    donorName: d.anonymous ? undefined : d.donor_name_en || undefined,
    mobile: d.anonymous ? undefined : d.mobile || undefined,
    email: d.email || undefined,
    status:
      d.status === 'verified'
        ? 'success'
        : d.status === 'failed' || d.status === 'cancelled'
          ? d.status
          : 'pending',
    receiptNo: d.receipt_no ?? undefined,
    createdAtISO: d.created_at,
  };
}

async function createViaApi(
  input: CreatePaymentInput,
): Promise<{ orderId: string; checkoutUrl?: string }> {
  const data = await apiJson<ApiDonation>('/api/v1/donations/donations/', {
    method: 'POST',
    body: JSON.stringify({
      purpose: input.purpose,
      amount: input.amount,
      method: input.method ?? '',
      anonymous: input.anonymous,
      name: input.anonymous ? '' : input.name ?? '',
      mobile: input.anonymous ? '' : input.mobile ?? '',
      email: input.email ?? '',
      project_code: input.projectCode ?? '',
      trip_slug: input.tripCode ?? '',
      institution_slug: input.institutionSlug ?? '',
    }),
  });
  // Real shurjoPay: initiate checkout server-side and hand the browser
  // to checkout_url; verification happens on callback/IPN, never here.
  // Initiate failures propagate — the form shows an error instead of
  // routing to a local fake-confirm page with no server checkout.
  const init = await apiJson<{ checkout_url: string }>(
    `/api/v1/donations/donations/${data.id}/initiate/`,
    { method: 'POST', body: '{}' },
  );
  return { orderId: data.transaction_ref, checkoutUrl: init.checkout_url };
}

async function verifyViaApi(orderId: string): Promise<PaymentOrder | null> {
  const data = await apiJson<ApiDonation>(
    `/api/v1/donations/donations/by-ref/?ref=${encodeURIComponent(orderId)}`,
  );
  return mapOrder(data);
}

export const donationRepository: DonationRepository = {
  purposes: () =>
    withApiFallback(async () => {
      const data = await apiJson<{ purposes: DonationPurposeId[] }>(
        '/api/v1/donations/purposes/',
      );
      return data.purposes?.length ? data.purposes : getDonationPurposes();
    }, getDonationPurposes),
  bankDetails: () =>
    withApiFallback(
      () => apiJson<BankDetails>('/api/v1/donations/bank-details/'),
      getBankDetails,
    ),
  publicTotals: () =>
    withApiFallback(
      // publish_totals off (or an API hiccup) degrades to no progress
      // bars — never fake figures.
      () => apiJson<PublicTotals>('/api/v1/content/public-totals/'),
      () => Promise.resolve({ publishTotals: false, funds: [] }),
    ),
  // Writes never fall back to a local fake order in API mode.
  createPayment: (input) =>
    API_ENABLED ? createViaApi(input) : createMockPayment(input),
  verifyPayment: (orderId) =>
    API_ENABLED ? verifyViaApi(orderId) : verifyMockPayment(orderId),
  async setOutcome(orderId, outcome) {
    if (API_ENABLED) {
      // Dev mock provider only; failures propagate so the gateway can
      // show an error instead of a fake success receipt.
      await apiJson('/api/v1/donations/donations/mock-complete/', {
        method: 'POST',
        body: JSON.stringify({ ref: orderId, outcome }),
      });
      return;
    }
    await setMockPaymentOutcome(orderId, outcome);
  },
};
