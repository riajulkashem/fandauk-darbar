import type { Locale } from '@/i18n/routing';

export type MahfilType = 'annual' | 'monthly' | 'weekly' | 'other';

/** Slot state shown as ticket badges (final plan §5.4 — text + icon, never colour alone). */
export type MahfilStatus = 'open' | 'requested' | 'booked' | 'completed';

export interface Mahfil {
  id: string;
  /** Present when this mahfil has a bookable/requested slot. */
  slotId?: string;
  title: Record<Locale, string>;
  type: MahfilType;
  districtId: string;
  districtLabel: Record<Locale, string>;
  /** ISO date (YYYY-MM-DD); display formatting goes through lib/format. */
  dateISO: string;
  venue: Record<Locale, string>;
  timeLabel: string;
  /** Event card description (API desc_bn/desc_en). */
  description?: Record<Locale, string>;
  status: MahfilStatus;
  /** Recurring-pattern entry awaiting Darbar confirmation — render VerifyTag. */
  verify?: boolean;
}

/** Booking form payload (final plan §5.5). Validated by schema.ts. */
export interface BookingRequest {
  slotId?: string;
  name: string;
  mobile: string;
  village: string;
  union?: string;
  upazila?: string;
  district: string;
  preferredDate: string;
  alternateDate?: string;
  eventType: string;
  expectedAttendance?: string;
  note?: string;
}
