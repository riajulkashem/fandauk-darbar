import type { Locale } from '@/i18n/routing';
import type { DonationPurposeId } from '@/features/donations/types';

/** Bilingual sample/CMS label, same shape as the public features. */
export type L = Record<Locale, string>;

/**
 * System roles (PRD "Users and access"): visitor and donor/member use the
 * public site and `/account`; the admin panel has three staff roles. The
 * `donor_member` demo role exists so reviewers can preview the least-
 * privilege view inside the panel — their own records only.
 */
export type AdminRole =
  | 'super_admin'
  | 'accountant'
  | 'content_editor'
  | 'donor_member';

export type AdminModule =
  | 'dashboard'
  | 'accounts'
  | 'donations'
  | 'mahfil'
  | 'members'
  | 'safar'
  | 'activities'
  | 'institutions'
  | 'content'
  | 'inbox'
  | 'messages'
  | 'users'
  | 'settings'
  | 'audit'
  | 'profile';

/** One record per person (PRD suggested addition) — demo people only. */
export interface Person {
  id: string;
  name: L;
  mobile: string;
  village: L;
  kinds: Array<'lifetime' | 'donor' | 'complex'>;
  /** Complex project ids (one person may belong to several projects). */
  projectIds: string[];
  /** API mode: verified total from the backend (mock mode computes it). */
  totalGiven?: number;
  /** API mode: backend primary key (for create-form selects). */
  pk?: number;
}

export interface StaffUser {
  id: string;
  personId?: string;
  name: L;
  email: string;
  role: AdminRole;
  status: 'active' | 'inactive';
  lastLoginISO: string;
}

export type FundId = DonationPurposeId | 'safar';
export type LedgerKind = 'income' | 'expense';
export type LedgerSource = 'donation' | 'safar' | 'institution' | 'manual';

export interface LedgerEntry {
  id: string;
  dateISO: string;
  fund: FundId;
  kind: LedgerKind;
  category: L;
  description: L;
  amount: number;
  sourceType: LedgerSource;
  /** Receipt / voucher / trip reference, demo text only. */
  sourceRef: string;
  recordedById: string;
  /** API mode: recorder display name from the backend. */
  recordedByName?: L;
  verificationStatus?: 'pending' | 'verified';
  voucherUrl?: string;
}

export interface FundSummary {
  fund: FundId;
  income: number;
  expense: number;
  balance: number;
}

export type DonationAdminStatus = 'verified' | 'pending' | 'failed';

export interface AdminDonation {
  id: string;
  receiptNo?: string;
  /** Person id, null for anonymous gifts (name never displayed). */
  personId: string | null;
  donorName?: L;
  anonymous: boolean;
  purpose: DonationPurposeId;
  amount: number;
  channel: L;
  /** Gateway/bank transaction reference (demo text). */
  transactionRef: string;
  status: DonationAdminStatus;
  postedToLedger: boolean;
  dateISO: string;
}

export interface CommitteeMembership {
  personId: string;
  role: L;
}

export interface Committee {
  id: string;
  name: L;
  termLabel: L;
  members: CommitteeMembership[];
}

export type SafarPaymentStatus = 'paid' | 'partial' | 'unpaid';

export interface SafarParticipantRow {
  personId: string;
  due: number;
  paid: number;
  status: SafarPaymentStatus;
}

export interface SafarExpenseRow {
  label: L;
  amount: number;
  posted: boolean;
}

export interface SafarAdminTrip {
  slug: string;
  expectedCount: number;
  registeredCount: number;
  collected: number;
  participants: SafarParticipantRow[];
  expenses: SafarExpenseRow[];
}

export interface InstitutionFinance {
  slug: string;
  incomeMonth: number;
  expenseMonth: number;
  incomeYear: number;
  expenseYear: number;
  studentsLabel?: L;
}

export type InboxKind = 'membership' | 'safar' | 'contact';
export type InboxStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'new'
  | 'read';

export interface InboxItem {
  id: string;
  kind: InboxKind;
  title: L;
  requester: L;
  mobile?: string;
  summary: L;
  dateISO: string;
  status: InboxStatus;
  /** API mode: underlying record id + raw kind for review actions. */
  refId?: string;
  rawKind?: 'application' | 'registration' | 'contact';
}

export type BookingAdminStatus = 'pending' | 'confirmed' | 'rejected';

export interface BookingAdminRow {
  id: string;
  mahfilId: string;
  title: L;
  dateISO: string;
  requester: L;
  mobile: string;
  village: L;
  eventType: L;
  expectedAttendees: string;
  status: BookingAdminStatus;
}

export type Channel = 'sms' | 'whatsapp';

export interface ContactRow {
  personId: string;
  channels: Channel[];
  optedIn: boolean;
}

export interface Campaign {
  id: string;
  title: L;
  channel: Channel;
  status: 'sent' | 'draft';
  recipients: number;
  delivered?: number;
  sentAtISO?: string;
}

export type AuditKind = 'finance' | 'content' | 'user' | 'mahfil' | 'settings';

export interface AuditEntry {
  id: string;
  atISO: string;
  actorId: string;
  /** API mode: actor display name from the backend. */
  actorName?: L;
  action: L;
  target: L;
  kind: AuditKind;
}

export interface ContentPageRow {
  id: string;
  title: L;
  slug: string;
  status: 'published' | 'draft';
  verify?: boolean;
  /** API mode: body text for the CMS editor (mock rows omit it). */
  body?: L;
  /** API mode: last-updated timestamp for the list row. */
  updatedAt?: string;
  /** Editorial foundation fields (API mode; mock rows may omit). */
  coverImageId?: number | null;
  coverImageUrl?: string;
  excerpt?: L;
  template?: string;
  publishedAt?: string;
  expiresAt?: string | null;
  seoTitle?: L;
  seoDescription?: L;
  authorName?: string;
}

export interface AdminSettings {
  publishTotals: boolean;
  officeNote: L;
}
