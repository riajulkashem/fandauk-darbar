import { API_ENABLED, apiFetch, apiJson, asList, withApiFallback } from '@/lib/api';
import { getStoredOrders } from '@/features/donations/mock';
import type { PaymentOrder } from '@/features/donations/types';
import type { Locale } from '@/i18n/routing';
import {
  MOCK_PROFILE_KEY,
  getMemberships,
  getMockDonor,
  getSampleDonations,
} from './mock';
import type {
  DonationRecord,
  DonorProfile,
  MembershipRecord,
  ProfileUpdate,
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
  /** Self-service profile (login email + person fields) for editing UI. */
  profile(): Promise<DonorProfile>;
  updateProfile(input: ProfileUpdate): Promise<DonorProfile>;
  /** Throws Error with server detail message on failure. */
  changePassword(current: string, next: string): Promise<void>;
}

interface ApiMe {
  email: string;
  person: {
    name_bn: string;
    name_en: string;
    mobile: string;
    village_bn: string;
    village_en: string;
    address_bn?: string;
    address_en?: string;
    photo?: number | null;
  } | null;
  profile?: { name_bn?: string; name_en?: string };
}

function meToProfile(data: ApiMe): DonorProfile {
  const p = data.person;
  return {
    id: 'me',
    name: {
      bn: p?.name_bn || data.profile?.name_bn || '',
      en: p?.name_en || data.profile?.name_en || '',
    },
    mobile: p?.mobile ?? '',
    email: data.email,
    village: { bn: p?.village_bn ?? '', en: p?.village_en ?? '' },
    address: { bn: p?.address_bn ?? '', en: p?.address_en ?? '' },
    photoId: p?.photo ?? undefined,
  };
}

async function parseError(res: Response): Promise<never> {
  let detail = `Request failed (${res.status})`;
  try {
    const body = (await res.json()) as Record<string, unknown>;
    const first = (v: unknown): string | undefined =>
      Array.isArray(v) && typeof v[0] === 'string' ? v[0] : undefined;
    detail =
      first(body.new_password) ??
      first(body.detail) ??
      first(body.current_password) ??
      first(body.email) ??
      detail;
  } catch {
    // non-JSON error body — generic message stands
  }
  throw new Error(detail);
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
      // API mode: only server records — never merge this device's local
      // mock orders into a real donor's history.
      return apiRecords.sort((a, b) =>
        b.dateISO.localeCompare(a.dateISO),
      );
    }, mockDonations),
  profile: () =>
    withApiFallback(
      async () => meToProfile(await apiJson<ApiMe>('/api/v1/auth/me/')),
      getMockDonor,
    ),
  updateProfile: async (input) => {
    if (API_ENABLED) {
      const data = await apiJson<ApiMe>('/api/v1/auth/me/', {
        method: 'PATCH',
        body: JSON.stringify({
          email: input.email,
          name_bn: input.name.bn,
          name_en: input.name.en,
          mobile: input.mobile,
          village_bn: input.village.bn,
          village_en: input.village.en,
          address_bn: input.address?.bn ?? '',
          address_en: input.address?.en ?? '',
          ...(input.photoId !== undefined ? { photo: input.photoId } : {}),
        }),
      });
      return meToProfile(data);
    }
    // Mock: persist the edited sample profile on this device.
    const current = await getMockDonor();
    const updated: DonorProfile = {
      ...current,
      name: input.name,
      mobile: input.mobile,
      email: input.email ?? current.email,
      village: input.village,
      address: input.address,
      photoId: input.photoId,
    };
    try {
      localStorage.setItem(MOCK_PROFILE_KEY, JSON.stringify(updated));
    } catch {
      // storage unavailable — updated copy is still returned
    }
    return updated;
  },
  changePassword: async (current, next) => {
    if (API_ENABLED) {
      const res = await apiFetch('/api/v1/auth/change-password/', {
        method: 'POST',
        body: JSON.stringify({ current_password: current, new_password: next }),
      });
      if (!res.ok) await parseError(res);
      return;
    }
    // Mock mode has no credential store; the form's own validation is
    // the demo behaviour (consistent with mock login).
    void current;
    void next;
  },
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
