import type { DonationRecord, DonorProfile, MembershipRecord } from './types';

/**
 * Sample donor-area data (UI phase). The donor is obviously fictional
 * (final plan hard rule: মোঃ নমুনা উত্তম). Phase 3 replaces bodies with
 * authenticated API calls scoped to the signed-in donor only.
 */

export const MOCK_PROFILE_KEY = 'darbar-mock-profile';

export async function getMockDonor(): Promise<DonorProfile> {
  const base: DonorProfile = {
    id: 'demo-donor',
    name: { bn: 'মোঃ নমুনা উত্তম', en: 'Md. Nomuna Uttam' },
    mobile: '01700000000',
    village: { bn: 'ফান্দাউক', en: 'Fandauk' },
  };
  try {
    const raw = localStorage.getItem(MOCK_PROFILE_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<DonorProfile>;
      return {
        ...base,
        ...saved,
        id: base.id,
        name: {
          bn: saved.name?.bn ?? base.name.bn,
          en: saved.name?.en ?? base.name.en,
        },
        village: {
          bn: saved.village?.bn ?? base.village?.bn ?? '',
          en: saved.village?.en ?? base.village?.en ?? '',
        },
      };
    }
  } catch {
    // storage unavailable — sample profile stands
  }
  return base;
}

export async function getSampleDonations(): Promise<DonationRecord[]> {
  return [
    { id: 'RCP-2026-901', receiptNo: 'RCP-2026-901', purpose: 'orphanage', amount: 5000, method: 'Islami Bank PLC', dateISO: '2026-12-10', status: 'success' },
    { id: 'RCP-2026-742', receiptNo: 'RCP-2026-742', purpose: 'mahfil', amount: 2000, method: 'bKash Merchant', dateISO: '2026-11-18', status: 'success' },
    { id: 'RCP-2026-519', receiptNo: 'RCP-2026-519', purpose: 'general', amount: 3000, method: 'Nagad Merchant', dateISO: '2026-10-04', status: 'success' },
    { id: 'sample-rcpt-2', receiptNo: 'DRB-2026-002B', purpose: 'hafizi', amount: 1000, method: 'bKash Merchant', dateISO: '2026-09-18', status: 'success' },
    { id: 'sample-rcpt-3', receiptNo: 'DRB-2026-003C', purpose: 'mahfil', amount: 500, method: 'Rocket', dateISO: '2026-07-02', status: 'success' },
    { id: 'sample-rcpt-4', receiptNo: 'DRB-2026-004D', purpose: 'general', amount: 2000, method: 'Nagad Merchant', dateISO: '2026-04-11', status: 'success' },
    { id: 'sample-rcpt-5', receiptNo: 'DRB-2025-005E', purpose: 'alia', amount: 100, method: 'Card (SSLCommerz)', dateISO: '2025-12-20', status: 'success' },
    { id: 'sample-rcpt-6', receiptNo: 'DRB-2026-006F', purpose: 'complex', amount: 2500, method: 'Islami Bank PLC', dateISO: '2026-02-14', status: 'success' },
    { id: 'sample-rcpt-7', receiptNo: 'DRB-2026-007G', purpose: 'mahfil', amount: 1000, method: 'bKash Merchant', dateISO: '2026-01-08', status: 'success' },
    { id: 'sample-rcpt-8', receiptNo: 'DRB-2025-008H', purpose: 'orphanage', amount: 300, method: 'bKash Merchant', dateISO: '2025-09-03', status: 'success' },
  ];
}

export async function getMemberships(): Promise<MembershipRecord[]> {
  return [
    {
      id: 'membership-1',
      type: 'lifetime',
      sinceLabel: { bn: '২০২৪ থেকে', en: 'Since 2024' },
      status: 'active',
    },
    {
      id: 'membership-2',
      type: 'complex',
      projectId: 'complex-building',
      sinceLabel: { bn: '২০২৫ থেকে', en: 'Since 2025' },
      status: 'active',
    },
  ];
}
