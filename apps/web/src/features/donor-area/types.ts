import type { Locale } from '@/i18n/routing';
import type { DonationPurposeId } from '@/features/donations/types';
import type { MembershipType } from '@/features/members/types';

export interface DonorProfile {
  id: string;
  name: Record<Locale, string>;
  mobile: string;
  email?: string;
  village?: Record<Locale, string>;
  address?: Record<Locale, string>;
  photoId?: number | null;
  photoUrl?: string;
}

/** Editable self-service profile fields (PATCH /auth/me/). */
export interface ProfileUpdate {
  email?: string;
  name: Record<Locale, string>;
  mobile: string;
  village: Record<Locale, string>;
  address?: Record<Locale, string>;
  photoId?: number | null;
}

/** One row of the donor's own history (sample records + own mock orders). */
export interface DonationRecord {
  id: string;
  receiptNo: string;
  purpose: DonationPurposeId;
  amount: number;
  /** Template payment-method label, when known. */
  method?: string;
  /** Donor display name from the order, when known. */
  donor?: string;
  /** ISO timestamp/date; display formatting via lib/format. */
  dateISO: string;
  status: 'success';
}

export interface MembershipRecord {
  id: string;
  type: MembershipType;
  /** Complex project id, when type is complex. */
  projectId?: string;
  sinceLabel: Record<Locale, string>;
  status: 'active';
}
