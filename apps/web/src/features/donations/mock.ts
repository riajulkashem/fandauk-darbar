import type { DonationPurposeId } from './types';

/** Purpose order shown across the site (home band, donate flow). */
export async function getDonationPurposes(): Promise<DonationPurposeId[]> {
  return ['orphanage', 'hafizi', 'alia', 'complex', 'mahfil', 'general'];
}
