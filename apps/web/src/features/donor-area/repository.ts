import { apiJson, asList, withApiFallback } from '@/lib/api';
import { getStoredOrders } from '@/features/donations/mock';
import type { PaymentOrder } from '@/features/donations/types';
import type { Locale } from '@/i18n/routing';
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
 * Data seam. API mode: profile/history/memberships come from the
 * token-scoped /donor/* endpoints (server returns only own records).
 * Mock mode (default) merges seeded samples with this device's
 * successful mock-gateway orders, as before.
 */
export interface DonorRepository {
  me(): Promise<DonorProfile>;
  donations(): Promise<DonationRecord[]>;
  memberships(): Promise<MembershipRecord[]>;
}

interface ApiDonation {
  id: number;
  purpose: DonationRecord['purpose'];
  amount: string;
  channel_en: string;
  donor_name_en: string;
  receipt_no: string | null;
  date: string;
}

interface ApiMembership {
  id: number;
  kind: MembershipRecord['type'];
  project_code: string | null;
  since_bn: string;
  since_en: string;
  status: string;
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

async function mockDonations(): Promise<DonationRecord[]> {
  const sample = await getSampleDonations();
  const own = getStoredOrders()
    .filter((o) => o.status === 'success')
    .map(orderToRecord);
  return [...own, ...sample].sort((a, b) => b.dateISO.localeCompare(a.dateISO));
}

export const donorRepository: DonorRepository = {
  me: () =>
    withApiFallback(async () => {
      const data = await apiJson<{
        code: string;
        name_bn: string;
        name_en: string;
        mobile: string;
      }>('/api/v1/donor/me/');
      return {
        id: data.code,
        name: { bn: data.name_bn, en: data.name_en } as Record<Locale, string>,
        mobile: data.mobile,
      };
    }, getMockDonor),
  donations: () =>
    withApiFallback(async () => {
      const data = await apiJson<unknown>('/api/v1/donor/donations/?page_size=200');
      const apiRecords = asList<ApiDonation>(data).map(
        (d): DonationRecord => ({
          id: String(d.id),
          receiptNo: d.receipt_no ?? String(d.id),
          purpose: d.purpose,
          amount: Number(d.amount),
          method: d.channel_en || undefined,
          donor: d.donor_name_en || undefined,
          dateISO: d.date,
          status: 'success',
        }),
      );
      const own = getStoredOrders()
        .filter((o) => o.status === 'success')
        .map(orderToRecord);
      return [...own, ...apiRecords].sort((a, b) =>
        b.dateISO.localeCompare(a.dateISO),
      );
    }, mockDonations),
  memberships: () =>
    withApiFallback(async () => {
      const data = await apiJson<unknown>('/api/v1/donor/memberships/');
      return asList<ApiMembership>(data).map(
        (m): MembershipRecord => ({
          id: String(m.id),
          type: m.kind,
          projectId: m.project_code ?? undefined,
          sinceLabel: { bn: m.since_bn, en: m.since_en },
          status: 'active',
        }),
      );
    }, getMemberships),
};
