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
} from './types';

/**
 * Data seam (final plan §7): pages/components import this repository,
 * never mock.ts. Phase 3 swaps mock bodies for backend calls —
 * createPayment returns a redirect URL, verifyPayment is the only
 * source of truth for paid status (the URL is never trusted).
 */
export interface DonationRepository {
  purposes(): Promise<DonationPurposeId[]>;
  bankDetails(): Promise<BankDetails>;
  createPayment(input: CreatePaymentInput): Promise<{ orderId: string }>;
  verifyPayment(orderId: string): Promise<PaymentOrder | null>;
  setOutcome(
    orderId: string,
    outcome: Exclude<PaymentStatus, 'pending'>,
  ): Promise<void>;
}

export const donationRepository: DonationRepository = {
  purposes: getDonationPurposes,
  bankDetails: getBankDetails,
  createPayment: createMockPayment,
  verifyPayment: verifyMockPayment,
  setOutcome: setMockPaymentOutcome,
};
