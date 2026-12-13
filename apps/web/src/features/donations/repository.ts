import { getDonationPurposes } from './mock';
import type { DonationPurposeId } from './types';

/** Data seam (final plan §7): pages import this repository, never mock.ts. */
export interface DonationRepository {
  purposes(): Promise<DonationPurposeId[]>;
}

export const donationRepository: DonationRepository = {
  purposes: getDonationPurposes,
};
