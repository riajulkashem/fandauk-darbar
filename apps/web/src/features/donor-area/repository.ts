import { getStoredOrders } from '@/features/donations/mock';
import type { PaymentOrder } from '@/features/donations/types';
import {
  getMemberships,
  getMockDonor,
  getSampleDonations,
} from './mock';
import type {
  DonationRecord,
  DonorProfile,
  MembershipRecord,
} from './types';

/**
 * Data seam (final plan §7/D1): the donor area reads through here.
 * History merges seeded sample records with this device's successful
 * mock-gateway orders; phase 3 scopes everything to the session donor.
 */
export interface DonorRepository {
  me(): Promise<DonorProfile>;
  donations(): Promise<DonationRecord[]>;
  memberships(): Promise<MembershipRecord[]>;
}

function orderToRecord(order: PaymentOrder): DonationRecord {
  return {
    id: order.id,
    receiptNo: order.receiptNo ?? '—',
    purpose: order.purpose,
    amount: order.amount,
    method: order.method,
    donor: order.donorName,
    dateISO: order.createdAtISO,
    status: 'success',
  };
}

export const donorRepository: DonorRepository = {
  me: getMockDonor,
  async donations(): Promise<DonationRecord[]> {
    const sample = await getSampleDonations();
    const own = getStoredOrders()
      .filter((o) => o.status === 'success')
      .map(orderToRecord);
    return [...own, ...sample].sort((a, b) =>
      b.dateISO.localeCompare(a.dateISO),
    );
  },
  memberships: getMemberships,
};
