import { API_ENABLED, apiJson, asList, withApiFallback } from '@/lib/api';
import { activitiesRepository } from '@/features/activities/repository';
import type { Activity, SafarTrip } from '@/features/activities/types';
import { contentRepository } from '@/features/content/repository';
import type { ContactInfo, Notice } from '@/features/content/types';
import { donationRepository } from '@/features/donations/repository';
import type { BankDetails } from '@/features/donations/types';
import { galleryRepository } from '@/features/gallery/repository';
import type { Album } from '@/features/gallery/types';
import { institutionRepository } from '@/features/institutions/repository';
import type { Institution } from '@/features/institutions/types';
import { prayerRepository } from '@/features/islamic-tools/repository';
import type { PrayerSettings } from '@/features/islamic-tools/types';
import { mahfilRepository } from '@/features/mahfil/repository';
import type { Mahfil } from '@/features/mahfil/types';
import { membersRepository } from '@/features/members/repository';
import type { ComplexProject } from '@/features/members/types';

import {
  canViewFinance,
  canViewModule,
  DEMO_CURRENT_PERSON_ID,
} from './access';
import {
  demoAudit,
  demoBookings,
  demoCampaigns,
  demoCommittees,
  demoContacts,
  demoContentPages,
  demoDonations,
  demoInbox,
  demoInstitutionFinance,
  demoLedger,
  demoPersons,
  demoSafars,
  demoSettings,
  demoStaffUsers,
} from './mock';
import type {
  AdminDonation,
  AdminRole,
  AdminSettings,
  AuditEntry,
  BookingAdminRow,
  Campaign,
  Committee,
  ContactRow,
  ContentPageRow,
  FundId,
  FundSummary,
  InboxItem,
  InstitutionFinance,
  LedgerEntry,
  Person,
  SafarAdminTrip,
  StaffUser,
} from './types';

export type { AdminDonation };

/**
 * Admin data seam (same pattern as the public features): pages import this
 * repository, never `mock.ts`. Phase 3 swaps bodies for API calls.
 * Every getter is role-scoped — a role that cannot view a module gets an
 * empty/undefined result, and the donor_member preview only ever sees the
 * demo donor's own records. Totals are computed from ledger rows.
 */

export function fundSummaries(entries: LedgerEntry[]): FundSummary[] {
  const byFund = new Map<FundId, FundSummary>();
  for (const e of entries) {
    const row =
      byFund.get(e.fund) ??
      ({ fund: e.fund, income: 0, expense: 0, balance: 0 } as FundSummary);
    if (e.kind === 'income') row.income += e.amount;
    else row.expense += e.amount;
    byFund.set(e.fund, row);
  }
  for (const row of byFund.values()) row.balance = row.income - row.expense;
  return [...byFund.values()].sort((a, b) => a.fund.localeCompare(b.fund));
}

export function totalGivenBy(personId: string): number {
  return demoDonations
    .filter((d) => d.personId === personId && d.status === 'verified')
    .reduce((sum, d) => sum + d.amount, 0);
}

function personById(id: string): Person | undefined {
  return demoPersons.find((p) => p.id === id);
}

export interface PagedResult<T> {
  items: T[];
  count: number;
  page: number;
  pageSize: number;
}

function parsePage<T, R>(
  data: unknown,
  page: number,
  pageSize: number,
  map: (row: T) => R,
): PagedResult<R> {
  const obj = data as { count?: number; results?: T[] } | null;
  if (obj && typeof obj === 'object' && Array.isArray(obj.results)) {
    return {
      items: obj.results.map(map),
      count: typeof obj.count === 'number' ? obj.count : obj.results.length,
      page,
      pageSize,
    };
  }
  const rows = asList<T>(data);
  return { items: rows.map(map), count: rows.length, page, pageSize };
}

function sliceMock<T>(rows: T[], page: number, pageSize: number): PagedResult<T> {
  const start = (Math.max(1, page) - 1) * pageSize;
  return {
    items: rows.slice(start, start + pageSize),
    count: rows.length,
    page: Math.max(1, page),
    pageSize,
  };
}

export interface MonthlyFlow {
  /** YYYY-MM */
  month: string;
  income: number;
  expense: number;
}

export interface AdminDashboard {
  pendingDonations: number;
  pendingDonationAmount: number;
  pendingInbox: number;
  pendingBookings: number;
  openSlots: number;
  upcomingMahfils: number;
  funds: FundSummary[];
  totalIncome: number;
  totalExpense: number;
  balance: number;
  /** Latest ledger month (YYYY-MM) and its totals — accountant KPIs. */
  latestMonth: string | null;
  monthIncome: number;
  monthExpense: number;
  monthlySeries: MonthlyFlow[];
  /** Previous month vs latest — MoM delta context for KPI cards. */
  prevMonth: MonthlyFlow | null;
  incomeDeltaPct: number | null;
  expenseDeltaPct: number | null;
  /** Cumulative balance at each month end in the series. */
  balanceSeries: number[];
  /** Funds with a negative balance (alert strip). */
  negativeFunds: FundSummary[];
  myTotalGiven: number;
  myDonationCount: number;
  /** Transactional emails that failed in the last 7 days (receipts,
   *  OTP, review outcomes) — SMTP health surfaced on the dashboard. */
  failedEmails7d: number;
  recentLedger: LedgerEntry[];
  recentAudit: AuditEntry[];
  recentFinanceAudit: AuditEntry[];
}

const mockAdminRepository = {
  personName(id: string | null | undefined) {
    if (!id) return null;
    return personById(id)?.name ?? null;
  },

  staffName(id: string): StaffUser['name'] | null {
    return demoStaffUsers.find((s) => s.id === id)?.name ?? null;
  },

  async dashboard(role: AdminRole): Promise<AdminDashboard> {
    const finance = canViewFinance(role);
    const entries = finance ? demoLedger : [];
    const funds = fundSummaries(entries);
    const mahfils = await mahfilRepository.list();
    const own =
      role === 'donor_member'
        ? demoDonations.filter((d) => d.personId === DEMO_CURRENT_PERSON_ID)
        : [];
    const monthly = new Map<string, MonthlyFlow>();
    for (const e of entries) {
      const month = e.dateISO.slice(0, 7);
      const row = monthly.get(month) ?? { month, income: 0, expense: 0 };
      if (e.kind === 'income') row.income += e.amount;
      else row.expense += e.amount;
      monthly.set(month, row);
    }
    const monthlySeries = [...monthly.values()].sort((a, b) =>
      a.month.localeCompare(b.month),
    );
    const latest = monthlySeries[monthlySeries.length - 1] ?? null;
    const prevMonth = monthlySeries[monthlySeries.length - 2] ?? null;
    const deltaPct = (curr: number, prev: number) =>
      prev === 0 ? null : Math.round(((curr - prev) / prev) * 100);
    let running = 0;
    const balanceSeries = monthlySeries.map((m) => {
      running += m.income - m.expense;
      return running;
    });
    const auditAll =
      role === 'super_admin' || role === 'accountant'
        ? [...demoAudit].sort((a, b) => b.atISO.localeCompare(a.atISO))
        : [];

    return {
      pendingDonations: finance
        ? demoDonations.filter((d) => d.status === 'pending').length
        : 0,
      pendingDonationAmount: finance
        ? demoDonations
            .filter((d) => d.status === 'pending')
            .reduce((s, d) => s + d.amount, 0)
        : 0,
      pendingInbox:
        role === 'super_admin' || role === 'content_editor'
          ? demoInbox.filter(
              (i) => i.status === 'pending' || i.status === 'new',
            ).length
          : 0,
      pendingBookings:
        role === 'super_admin' || role === 'content_editor'
          ? demoBookings.filter((b) => b.status === 'pending').length
          : 0,
      openSlots: mahfils.filter((m) => m.status === 'open').length,
      upcomingMahfils: mahfils.filter((m) => m.status !== 'completed').length,
      funds,
      totalIncome: funds.reduce((s, f) => s + f.income, 0),
      totalExpense: funds.reduce((s, f) => s + f.expense, 0),
      balance: funds.reduce((s, f) => s + f.balance, 0),
      latestMonth: latest?.month ?? null,
      monthIncome: latest?.income ?? 0,
      monthExpense: latest?.expense ?? 0,
      monthlySeries,
      prevMonth,
      incomeDeltaPct:
        latest && prevMonth ? deltaPct(latest.income, prevMonth.income) : null,
      expenseDeltaPct:
        latest && prevMonth ? deltaPct(latest.expense, prevMonth.expense) : null,
      balanceSeries,
      negativeFunds: funds.filter((f) => f.balance < 0),
      myTotalGiven: own
        .filter((d) => d.status === 'verified')
        .reduce((s, d) => s + d.amount, 0),
      myDonationCount: own.filter((d) => d.status === 'verified').length,
      failedEmails7d: 0,
      recentLedger: [...entries]
        .sort((a, b) => b.dateISO.localeCompare(a.dateISO))
        .slice(0, 5),
      recentAudit: auditAll.slice(0, 5),
      recentFinanceAudit: auditAll
        .filter((a) => a.kind === 'finance')
        .slice(0, 5),
    };
  },

  ledger(role: AdminRole): LedgerEntry[] {
    if (!canViewFinance(role)) return [];
    return [...demoLedger].sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  },

  funds(role: AdminRole): FundSummary[] {
    return fundSummaries(this.ledger(role));
  },

  donations(role: AdminRole): AdminDonation[] {
    if (role === 'donor_member') {
      return demoDonations
        .filter((d) => d.personId === DEMO_CURRENT_PERSON_ID)
        .sort((a, b) => b.dateISO.localeCompare(a.dateISO));
    }
    if (!canViewFinance(role)) return [];
    return [...demoDonations].sort((a, b) =>
      b.dateISO.localeCompare(a.dateISO),
    );
  },

  persons(role: AdminRole): Person[] {
    if (role === 'donor_member') {
      return demoPersons.filter((p) => p.id === DEMO_CURRENT_PERSON_ID);
    }
    if (!canViewModule(role, 'members')) return [];
    return demoPersons;
  },

  committees(role: AdminRole): Committee[] {
    if (!canViewModule(role, 'members')) return [];
    if (role === 'donor_member') {
      return demoCommittees
        .map((c) => ({
          ...c,
          members: c.members.filter(
            (m) => m.personId === DEMO_CURRENT_PERSON_ID,
          ),
        }))
        .filter((c) => c.members.length > 0);
    }
    return demoCommittees;
  },

  async complexProjects(): Promise<ComplexProject[]> {
    return membersRepository.complexProjects();
  },

  /** Public trip info merged with admin participant/payment rows. */
  async safars(
    role: AdminRole,
  ): Promise<
    Array<{
      trip: SafarTrip;
      admin: SafarAdminTrip | null;
      participants: SafarAdminTrip['participants'];
    }>
  > {
    if (!canViewModule(role, 'safar')) return [];
    const trips = await activitiesRepository.safars();
    return trips.map((trip) => {
      const admin = demoSafars.find((s) => s.slug === trip.slug) ?? null;
      if (!admin) return { trip, admin: null, participants: [] };
      if (role === 'content_editor') {
        // Content role sees trips, never participant payment amounts.
        return { trip, admin, participants: [] };
      }
      if (role === 'donor_member') {
        return {
          trip,
          admin,
          participants: admin.participants.filter(
            (p) => p.personId === DEMO_CURRENT_PERSON_ID,
          ),
        };
      }
      return { trip, admin, participants: admin.participants };
    });
  },

  async activities(): Promise<Activity[]> {
    return activitiesRepository.upcoming();
  },

  async mahfils(): Promise<Mahfil[]> {
    return mahfilRepository.list();
  },

  bookings(role: AdminRole): BookingAdminRow[] {
    if (!canViewModule(role, 'mahfil')) return [];
    return demoBookings;
  },

  async institutions(
    role: AdminRole,
  ): Promise<Array<{ institution: Institution; finance?: InstitutionFinance }>> {
    if (!canViewModule(role, 'institutions')) return [];
    const list = await institutionRepository.list();
    const finance = canViewFinance(role);
    return list.map((institution) => ({
      institution,
      finance: finance
        ? demoInstitutionFinance.find((f) => f.slug === institution.slug)
        : undefined,
    }));
  },

  async notices(role: AdminRole): Promise<Notice[]> {
    if (!canViewModule(role, 'content')) return [];
    return contentRepository.notices.list();
  },

  async albums(role: AdminRole): Promise<Album[]> {
    if (!canViewModule(role, 'content')) return [];
    return galleryRepository.albums();
  },

  async contactInfo(role: AdminRole): Promise<ContactInfo | null> {
    if (!canViewModule(role, 'content')) return null;
    return contentRepository.contact();
  },

  contentPages(role: AdminRole): ContentPageRow[] {
    if (!canViewModule(role, 'content')) return [];
    return demoContentPages;
  },

  inbox(role: AdminRole): InboxItem[] {
    if (!canViewModule(role, 'inbox')) return [];
    return [...demoInbox].sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  },

  contacts(role: AdminRole): ContactRow[] {
    if (!canViewModule(role, 'messages')) return [];
    return demoContacts;
  },

  /** Contacts enriched with the linked person record (single-profile rule). */
  contactRows(role: AdminRole): Array<ContactRow & { person: Person }> {
    if (!canViewModule(role, 'messages')) return [];
    return demoContacts.flatMap((c) => {
      const person = personById(c.personId);
      return person ? [{ ...c, person }] : [];
    });
  },

  campaigns(role: AdminRole): Campaign[] {
    if (!canViewModule(role, 'messages')) return [];
    return demoCampaigns;
  },

  users(role: AdminRole): StaffUser[] {
    if (!canViewModule(role, 'users')) return [];
    return demoStaffUsers;
  },

  audit(role: AdminRole): AuditEntry[] {
    if (!canViewModule(role, 'audit')) return [];
    return [...demoAudit].sort((a, b) => b.atISO.localeCompare(a.atISO));
  },

  async prayerSettings(role: AdminRole): Promise<PrayerSettings | null> {
    if (!canViewModule(role, 'settings')) return null;
    return prayerRepository.settings();
  },

  async bankDetails(role: AdminRole): Promise<BankDetails | null> {
    if (!canViewModule(role, 'settings')) return null;
    return donationRepository.bankDetails();
  },

  settings(role: AdminRole): AdminSettings | null {
    if (!canViewModule(role, 'settings')) return null;
    return demoSettings;
  },
};

/* ------------------------------------------------------------------ */
/* API mode (NEXT_PUBLIC_USE_API=1): remote adapters over the mock     */
/* fallback above. Server endpoints are role-scoped; adapters map the  */
/* DRF payloads onto the same frontend types.                          */
/* ------------------------------------------------------------------ */

interface ApiLedgerRow {
  id: number;
  fund_code: string;
  kind: LedgerEntry['kind'];
  category_bn: string;
  category_en: string;
  description_bn: string;
  description_en: string;
  amount: string;
  source_type: LedgerEntry['sourceType'];
  source_ref: string;
  date: string;
  recorded_by: number | null;
  recorded_by_name?: { bn: string; en: string };
  verification_status?: 'pending' | 'verified';
  voucher_url?: string | null;
}

const mapLedger = (e: ApiLedgerRow): LedgerEntry => ({
  id: String(e.id),
  dateISO: e.date,
  fund: e.fund_code as FundId,
  kind: e.kind,
  category: { bn: e.category_bn, en: e.category_en },
  description: { bn: e.description_bn, en: e.description_en },
  amount: Number(e.amount),
  sourceType: e.source_type,
  sourceRef: e.source_ref,
  recordedById: e.recorded_by != null ? String(e.recorded_by) : '',
  recordedByName: e.recorded_by_name,
  verificationStatus: e.verification_status,
  voucherUrl: e.voucher_url ?? undefined,
});

interface ApiDonationRow {
  id: number;
  person_code: string | null;
  donor_name_bn: string;
  donor_name_en: string;
  anonymous: boolean;
  purpose: AdminDonation['purpose'];
  amount: string;
  channel_bn: string;
  channel_en: string;
  status: AdminDonation['status'];
  transaction_ref: string;
  receipt_no: string | null;
  date: string;
}

const mapAdminDonation = (d: ApiDonationRow): AdminDonation => ({
  id: String(d.id),
  receiptNo: d.receipt_no ?? undefined,
  personId: d.anonymous ? null : d.person_code,
  donorName: d.anonymous
    ? undefined
    : { bn: d.donor_name_bn, en: d.donor_name_en },
  anonymous: d.anonymous,
  purpose: d.purpose,
  amount: Number(d.amount),
  channel: { bn: d.channel_bn, en: d.channel_en },
  transactionRef: d.transaction_ref,
  status: d.status,
  postedToLedger: d.status === 'verified',
  dateISO: d.date,
});

interface ApiDashboard {
  pendingDonations: number;
  pendingDonationAmount: number;
  pendingInbox: number;
  pendingBookings: number;
  openSlots: number;
  upcomingMahfils: number;
  funds: Array<{ fund: FundId; income: number; expense: number; balance: number }>;
  totalIncome: number;
  totalExpense: number;
  balance: number;
  latestMonth: string | null;
  monthIncome: number;
  monthExpense: number;
  monthlySeries: MonthlyFlow[];
  prevMonth: MonthlyFlow | null;
  incomeDeltaPct: number | null;
  expenseDeltaPct: number | null;
  balanceSeries: number[];
  negativeFunds: AdminDashboard['funds'];
  myTotalGiven: number;
  myDonationCount: number;
  failedEmails7d?: number;
  recentLedger: Array<Parameters<typeof mapLedger>[0] & { dateISO?: string }>;
  recentAudit: AuditEntry[];
  recentFinanceAudit: AuditEntry[];
}

async function dashboardFromApi(): Promise<AdminDashboard> {
  const d = await apiJson<ApiDashboard>('/api/v1/admin/dashboard/');
  return {
    ...d,
    failedEmails7d: d.failedEmails7d ?? 0,
    funds: d.funds.map((f) => ({ ...f, income: Number(f.income), expense: Number(f.expense), balance: Number(f.balance) })),
    negativeFunds: d.funds.filter((f) => Number(f.balance) < 0).map((f) => ({
      fund: f.fund, income: Number(f.income), expense: Number(f.expense), balance: Number(f.balance),
    })),
    monthlySeries: d.monthlySeries.map((m) => ({ ...m, income: Number(m.income), expense: Number(m.expense) })),
    prevMonth: d.prevMonth ? { ...d.prevMonth, income: Number(d.prevMonth.income), expense: Number(d.prevMonth.expense) } : null,
    recentLedger: (d.recentLedger as unknown as Array<Record<string, unknown>>).map((e) =>
      mapLedger({
        id: Number(e.id),
        fund_code: String(e.fund_code ?? e.fund),
        kind: e.kind as LedgerEntry['kind'],
        category_bn: (e.category as { bn: string }).bn,
        category_en: (e.category as { en: string }).en,
        description_bn: ((e.description as { bn: string })?.bn ?? ''),
        description_en: ((e.description as { en: string })?.en ?? ''),
        amount: String(e.amount),
        source_type: e.sourceType as LedgerEntry['sourceType'],
        source_ref: String(e.sourceRef ?? ''),
        date: String(e.dateISO ?? e.date ?? ''),
        recorded_by: e.recordedById ? Number(e.recordedById) : null,
      }),
    ),
  };
}

interface ApiPersonRow {
  id: number;
  code: string;
  name_bn: string;
  name_en: string;
  mobile: string;
  village_bn: string;
  village_en: string;
  memberships: Array<{ kind: Person['kinds'][number]; project_code: string | null }>;
  total_given: string;
}

const mapPerson = (p: ApiPersonRow): Person => ({
  id: p.code,
  name: { bn: p.name_bn, en: p.name_en },
  mobile: p.mobile,
  village: { bn: p.village_bn, en: p.village_en },
  kinds: [...new Set((p.memberships ?? []).map((m) => m.kind))],
  projectIds: (p.memberships ?? [])
    .filter((m) => m.kind === 'complex' && m.project_code)
    .map((m) => m.project_code as string),
  totalGiven: Number(p.total_given),
  pk: p.id,
});

interface ApiSettingsComposite {
  prayer: PrayerSettings;
  bankDetails: BankDetails;
  publishTotals: boolean;
  officeNote: { bn: string; en: string };
}

const settingsComposite = () =>
  apiJson<ApiSettingsComposite>('/api/v1/admin/settings/');

/**
 * Exported repository: API-backed when NEXT_PUBLIC_USE_API=1 (with mock
 * fallback per call), mock-backed otherwise. All data getters are
 * async; pages await them. Role scoping is enforced server-side in
 * API mode and by the mock getters' role checks in mock mode.
 */
/** The signed-in user's linked person code (API mode) or the demo
 *  donor id (mock). Used to scope the donor-member preview to the
 *  real person instead of the hardcoded demo identity. */
async function currentPersonCode(): Promise<string | null> {
  if (!API_ENABLED) return DEMO_CURRENT_PERSON_ID;
  try {
    const me = await apiJson<{ person?: { code?: string | null } | null }>(
      '/api/v1/auth/me/',
    );
    return me.person?.code ?? null;
  } catch {
    return null;
  }
}

export const adminRepository = {
  // API rows carry their own display names (recordedByName, actorName,
  // person names in lists); the demo-name lookups are mock-mode only.
  personName: (id: string | null | undefined) =>
    API_ENABLED ? null : mockAdminRepository.personName(id),
  staffName: (id: string) =>
    API_ENABLED ? null : mockAdminRepository.staffName(id),

  dashboard: (role: AdminRole) =>
    withApiFallback(dashboardFromApi, () => mockAdminRepository.dashboard(role)),

  ledger: (role: AdminRole) =>
    withApiFallback(async () => {
      if (!canViewFinance(role)) return [];
      const data = await apiJson<unknown>('/api/v1/accounts/ledger/?page_size=200');
      return asList<ApiLedgerRow>(data).map(mapLedger);
    }, async () => mockAdminRepository.ledger(role)),

  funds: (role: AdminRole) =>
    withApiFallback(async () => {
      if (!canViewFinance(role)) return [];
      const data = await apiJson<
        Array<{ fund: FundId; income: string; expense: string; balance: string }>
      >('/api/v1/accounts/funds/summary/');
      return data.map((f) => ({
        fund: f.fund,
        income: Number(f.income),
        expense: Number(f.expense),
        balance: Number(f.balance),
      }));
    }, async () => mockAdminRepository.funds(role)),

  donations: (role: AdminRole) =>
    withApiFallback(async () => {
      if (role === 'donor_member') {
        const data = await apiJson<unknown>('/api/v1/donor/donations/?page_size=200');
        return asList<ApiDonationRow>(data).map(mapAdminDonation);
      }
      if (!canViewFinance(role)) return [];
      const data = await apiJson<unknown>('/api/v1/donations/donations/?page_size=200');
      return asList<ApiDonationRow>(data).map(mapAdminDonation);
    }, async () => mockAdminRepository.donations(role)),

  persons: (role: AdminRole) =>
    withApiFallback(async () => {
      if (!canViewModule(role, 'members')) return [];
      const data = await apiJson<unknown>('/api/v1/persons/?page_size=200');
      const people = asList<ApiPersonRow>(data).map(mapPerson);
      if (role === 'donor_member') {
        const code = await currentPersonCode();
        return code ? people.filter((p) => p.id === code) : [];
      }
      return people;
    }, async () => mockAdminRepository.persons(role)),

  committees: (role: AdminRole) =>
    withApiFallback(async () => {
      const data = await apiJson<unknown>('/api/v1/members/committees/?page_size=200');
      // Donor preview: strip other members' rows (same as the mock).
      const myCode =
        role === 'donor_member' ? await currentPersonCode() : null;
      return asList<{
        code: string;
        name_bn: string;
        name_en: string;
        term_bn: string;
        term_en: string;
        members: Array<{
          person_code: string;
          role_bn: string;
          role_en: string;
        }>;
      }>(data).map((c) => ({
        id: c.code,
        name: { bn: c.name_bn, en: c.name_en },
        termLabel: { bn: c.term_bn, en: c.term_en },
        members: (c.members ?? [])
          .filter((m) => !myCode || m.person_code === myCode)
          .map((m) => ({
            personId: m.person_code,
            role: { bn: m.role_bn, en: m.role_en },
          })),
      }));
    }, async () => mockAdminRepository.committees(role)),

  complexProjects: () => membersRepository.complexProjects(),

  async safars(role: AdminRole) {
    return withApiFallback(async () => {
      if (!canViewModule(role, 'safar')) return [];
      const trips = await activitiesRepository.safars();
      const data = await apiJson<unknown>('/api/v1/safar/trips/?page_size=200');
      // Donor preview: resolve the signed-in person's code once.
      const myCode =
        role === 'donor_member' ? await currentPersonCode() : null;
      const bySlug = new Map(
        asList<{
          slug: string;
          participants: Array<{
            person_code: string;
            due?: string;
            paid?: string;
            payment_status: string | null;
          }>;
          expenses: Array<{ label_bn: string; label_en: string; amount: string; posted: boolean }>;
          expected_count: number;
          registered_count: number;
          collected: string;
        }>(data).map((t) => [t.slug, t]),
      );
      return trips.map((trip) => {
        const row = bySlug.get(trip.slug);
        if (!row) return { trip, admin: null, participants: [] };
        let participants = (row.participants ?? []).map((p) => ({
          personId: p.person_code,
          due: Number(p.due ?? 0),
          paid: Number(p.paid ?? 0),
          status: (p.payment_status ?? 'unpaid') as SafarAdminTrip['participants'][number]['status'],
        }));
        // Same stripping as the mock adapter: no payment rows for the
        // content role, only own rows for the donor preview.
        if (role === 'content_editor') participants = [];
        if (role === 'donor_member') {
          participants = myCode
            ? participants.filter((p) => p.personId === myCode)
            : [];
        }
        const admin: SafarAdminTrip = {
          slug: trip.slug,
          expectedCount: row.expected_count,
          registeredCount: row.registered_count,
          collected: Number(row.collected),
          participants,
          expenses: (row.expenses ?? []).map((x) => ({
            label: { bn: x.label_bn, en: x.label_en },
            amount: Number(x.amount),
            posted: x.posted,
          })),
        };
        return { trip, admin, participants };
      });
    }, () => mockAdminRepository.safars(role));
  },

  activities: () => activitiesRepository.upcoming(),
  mahfils: () => mahfilRepository.list(),

  bookings: (role: AdminRole) =>
    withApiFallback(async () => {
      if (!canViewModule(role, 'mahfil')) return [];
      const [data, mahfils] = await Promise.all([
        apiJson<unknown>('/api/v1/mahfil/bookings/?page_size=200'),
        mahfilRepository.list(),
      ]);
      const byCode = new Map(mahfils.map((m) => [m.id, m]));
      return asList<{
        id: number;
        mahfil_code: string | null;
        name: string;
        mobile: string;
        village_bn: string;
        village_en: string;
        event_type_bn: string;
        event_type_en: string;
        expected_attendance: string;
        preferred_date: string;
        status: BookingAdminRow['status'];
      }>(data).map((b) => {
        const mahfil = b.mahfil_code ? byCode.get(b.mahfil_code) : undefined;
        return {
          id: String(b.id),
          mahfilId: b.mahfil_code ?? '',
          title: mahfil?.title ?? { bn: b.event_type_bn, en: b.event_type_en },
          dateISO: mahfil?.dateISO ?? b.preferred_date,
          requester: { bn: b.name, en: b.name },
          mobile: b.mobile,
          village: { bn: b.village_bn, en: b.village_en },
          eventType: { bn: b.event_type_bn, en: b.event_type_en },
          expectedAttendees: b.expected_attendance,
          status: b.status,
        };
      });
    }, async () => mockAdminRepository.bookings(role)),

  institutions: (role: AdminRole) =>
    withApiFallback(async () => {
      if (!canViewModule(role, 'institutions')) return [];
      const list = await institutionRepository.list();
      if (!canViewFinance(role)) {
        return list.map((institution) => ({ institution, finance: undefined }));
      }
      return Promise.all(
        list.map(async (institution) => {
          try {
            const f = await apiJson<{
              income_month: string;
              expense_month: string;
              income_year: string;
              expense_year: string;
            }>(`/api/v1/institutions/institutions/${institution.slug}/finance/`);
            const finance: InstitutionFinance = {
              slug: institution.slug,
              incomeMonth: Number(f.income_month),
              expenseMonth: Number(f.expense_month),
              incomeYear: Number(f.income_year),
              expenseYear: Number(f.expense_year),
            };
            return { institution, finance };
          } catch {
            return { institution, finance: undefined };
          }
        }),
      );
    }, () => mockAdminRepository.institutions(role)),

  notices: (role: AdminRole) => mockAdminRepository.notices(role),
  albums: (role: AdminRole) => mockAdminRepository.albums(role),
  contactInfo: (role: AdminRole) => mockAdminRepository.contactInfo(role),

  /**
   * CMS composites (home intro / hero / lineage / about / leadership /
   * history) from the public seams. No outer withApiFallback:
   * contentRepository already falls back to mock (and logs) once —
   * nesting doubled the log lines and, in production, re-ran the
   * failing request.
   */
  homeIntro: async (role: AdminRole) =>
    canViewModule(role, 'content') ? contentRepository.homeIntro() : null,

  hero: async (role: AdminRole) =>
    canViewModule(role, 'content') ? contentRepository.hero() : null,

  lineage: async (role: AdminRole) =>
    canViewModule(role, 'content') ? contentRepository.lineage() : null,

  /** Typed leadership rows (with API ids) for the নেতৃত্ব tab sync. */
  leadership: async (role: AdminRole) =>
    canViewModule(role, 'content') ? contentRepository.leadership() : [],

  historySection: async (role: AdminRole) =>
    canViewModule(role, 'content') ? contentRepository.historySection() : null,

  /** Mahfil section copy doc for the copy editor on /admin/mahfil. */
  mahfilSection: async (role: AdminRole) =>
    canViewModule(role, 'content') ? contentRepository.mahfilSection() : null,

  /** Donate section copy doc for the editor on /admin/donations. */
  donateSection: async (role: AdminRole) =>
    canViewModule(role, 'content') ? contentRepository.donateSection() : null,

  /** Consolidated section-headings doc (overview editor). */
  sectionHeadings: async (role: AdminRole) =>
    canViewModule(role, 'content') ? contentRepository.sectionHeadings() : null,

  /** Membership section doc for the editor on /admin/members. */
  membershipSection: async (role: AdminRole) =>
    canViewModule(role, 'content') ? contentRepository.membershipSection() : null,

  /** Contact section doc for the CMS contact panel. */
  contactSection: async (role: AdminRole) =>
    canViewModule(role, 'content') ? contentRepository.contactSection() : null,

  /** Gallery books & audio doc for the CMS gallery panel. */
  galleryMedia: async (role: AdminRole) =>
    canViewModule(role, 'content') ? contentRepository.galleryMedia() : null,

  aboutContent: async (role: AdminRole) =>
    canViewModule(role, 'content') ? contentRepository.about() : null,

  historyEntries: async (role: AdminRole) =>
    canViewModule(role, 'content') ? contentRepository.history() : [],

  contentPages: (role: AdminRole) =>
    withApiFallback(async () => {
      if (!canViewModule(role, 'content')) return [];
      const data = await apiJson<unknown>('/api/v1/content/pages/?page_size=200');
      return asList<{
        slug: string;
        title_bn: string;
        title_en: string;
        body_bn?: string;
        body_en?: string;
        status: string;
        verify: boolean;
        updated_at?: string;
        excerpt_bn?: string;
        excerpt_en?: string;
        cover_image?: number | null;
        cover_url?: string | null;
        template?: string;
        published_at?: string | null;
        expires_at?: string | null;
        seo_title_bn?: string;
        seo_title_en?: string;
        seo_description_bn?: string;
        seo_description_en?: string;
        author_name?: string;
      }>(data).map((p) => ({
        id: p.slug,
        title: { bn: p.title_bn, en: p.title_en },
        slug: `/${p.slug}`,
        status: (p.status === 'published' ? 'published' : 'draft') as ContentPageRow['status'],
        verify: p.verify || undefined,
        body: { bn: p.body_bn ?? '', en: p.body_en ?? '' },
        updatedAt: p.updated_at,
        coverImageId: p.cover_image ?? undefined,
        coverImageUrl: p.cover_url ?? undefined,
        excerpt:
          p.excerpt_bn || p.excerpt_en
            ? { bn: p.excerpt_bn ?? '', en: p.excerpt_en ?? '' }
            : undefined,
        template: p.template,
        publishedAt: p.published_at ?? undefined,
        expiresAt: p.expires_at ?? undefined,
        seoTitle:
          p.seo_title_bn || p.seo_title_en
            ? { bn: p.seo_title_bn ?? '', en: p.seo_title_en ?? '' }
            : undefined,
        seoDescription:
          p.seo_description_bn || p.seo_description_en
            ? { bn: p.seo_description_bn ?? '', en: p.seo_description_en ?? '' }
            : undefined,
        authorName: p.author_name || undefined,
      }));
    }, async () => mockAdminRepository.contentPages(role)),

  inboxPaged: (role: AdminRole, page = 1, pageSize = 20): Promise<PagedResult<InboxItem>> =>
    withApiFallback(async () => {
      if (!canViewModule(role, 'inbox')) return { items: [], count: 0, page, pageSize };
      const data = await apiJson<unknown>(
        `/api/v1/admin/inbox/?page=${page}&page_size=${pageSize}`,
      );
      return parsePage<
        {
          id: string;
          kind: InboxItem['kind'];
          title: { bn: string; en: string };
          requester: string;
          mobile?: string;
          summary: { bn: string; en: string };
          dateISO: string;
          status: InboxItem['status'];
          _kind: InboxItem['rawKind'];
          ref_id: number;
        },
        InboxItem
      >(data, page, pageSize, (i) => ({
        id: String(i.ref_id),
        kind: i.kind,
        title: i.title,
        requester: { bn: i.requester, en: i.requester },
        mobile: i.mobile,
        summary: i.summary,
        dateISO: i.dateISO,
        status: i.status,
        refId: String(i.ref_id),
        rawKind: i._kind,
      }));
    }, async () => sliceMock(await mockAdminRepository.inbox(role), page, pageSize)),

  inbox: (role: AdminRole) =>
    withApiFallback(async () => {
      if (!canViewModule(role, 'inbox')) return [];
      const data = await apiJson<unknown>('/api/v1/admin/inbox/');
      return asList<{
        id: string;
        kind: InboxItem['kind'];
        title: { bn: string; en: string };
        requester: string;
        mobile?: string;
        summary: { bn: string; en: string };
        dateISO: string;
        status: InboxItem['status'];
        _kind: InboxItem['rawKind'];
        ref_id: number;
      }>(data).map((i) => ({
        id: String(i.ref_id),
        kind: i.kind,
        title: i.title,
        requester: { bn: i.requester, en: i.requester },
        mobile: i.mobile,
        summary: i.summary,
        dateISO: i.dateISO,
        status: i.status,
        refId: String(i.ref_id),
        rawKind: i._kind,
      }));
    }, async () => mockAdminRepository.inbox(role)),

  contacts: (role: AdminRole) =>
    withApiFallback(async () => {
      if (!canViewModule(role, 'messages')) return [];
      const data = await apiJson<unknown>('/api/v1/messaging/contacts/?page_size=200');
      return asList<{ person_code: string; channels: string[]; opted_in: boolean }>(data).map(
        (c) => ({
          personId: c.person_code,
          channels: c.channels as ContactRow['channels'],
          optedIn: c.opted_in,
        }),
      );
    }, async () => mockAdminRepository.contacts(role)),

  contactRows: (role: AdminRole) =>
    withApiFallback(async () => {
      if (!canViewModule(role, 'messages')) return [];
      const data = await apiJson<unknown>('/api/v1/messaging/contacts/?page_size=200');
      return asList<{
        person_code: string;
        name_bn: string;
        name_en: string;
        mobile: string;
        village_bn: string;
        village_en: string;
        channels: string[];
        opted_in: boolean;
      }>(data).map((c) => ({
        personId: c.person_code,
        channels: c.channels as ContactRow['channels'],
        optedIn: c.opted_in,
        person: {
          id: c.person_code,
          name: { bn: c.name_bn, en: c.name_en },
          mobile: c.mobile,
          village: { bn: c.village_bn, en: c.village_en },
          kinds: [],
          projectIds: [],
        } as Person,
      }));
    }, async () => mockAdminRepository.contactRows(role)),

  campaigns: (role: AdminRole) =>
    withApiFallback(async () => {
      if (!canViewModule(role, 'messages')) return [];
      const data = await apiJson<unknown>('/api/v1/messaging/campaigns/?page_size=200');
      return asList<{
        id: number;
        title_bn: string;
        title_en: string;
        channel: Campaign['channel'];
        status: Campaign['status'];
        recipients: number;
        delivered: number | null;
        sent_at: string | null;
      }>(data).map((c) => ({
        id: String(c.id),
        title: { bn: c.title_bn, en: c.title_en },
        channel: c.channel,
        status: c.status,
        recipients: c.recipients,
        delivered: c.delivered ?? undefined,
        sentAtISO: c.sent_at ?? undefined,
      }));
    }, async () => mockAdminRepository.campaigns(role)),

  usersPaged: (role: AdminRole, page = 1, pageSize = 20): Promise<PagedResult<StaffUser>> =>
    withApiFallback(async () => {
      if (!canViewModule(role, 'users')) return { items: [], count: 0, page, pageSize };
      const data = await apiJson<unknown>(
        `/api/v1/admin/users/?page=${page}&page_size=${pageSize}`,
      );
      return parsePage<
        {
          id: string;
          name: { bn: string; en: string };
          email: string;
          role: StaffUser['role'];
          status: StaffUser['status'];
          lastLoginISO: string;
          person_code: string | null;
        },
        StaffUser
      >(data, page, pageSize, (u) => ({
        id: u.id,
        personId: u.person_code ?? undefined,
        name: u.name,
        email: u.email,
        role: u.role,
        status: u.status,
        lastLoginISO: u.lastLoginISO,
      }));
    }, async () => sliceMock(await mockAdminRepository.users(role), page, pageSize)),

  users: (role: AdminRole) =>
    withApiFallback(async () => {
      if (!canViewModule(role, 'users')) return [];
      const data = await apiJson<unknown>('/api/v1/admin/users/');
      return asList<{
        id: string;
        name: { bn: string; en: string };
        email: string;
        role: StaffUser['role'];
        status: StaffUser['status'];
        lastLoginISO: string;
        person_code: string | null;
      }>(data).map((u) => ({
        id: u.id,
        personId: u.person_code ?? undefined,
        name: u.name,
        email: u.email,
        role: u.role,
        status: u.status,
        lastLoginISO: u.lastLoginISO,
      }));
    }, async () => mockAdminRepository.users(role)),

  auditPaged: (role: AdminRole, page = 1, pageSize = 20): Promise<PagedResult<AuditEntry>> =>
    withApiFallback(async () => {
      if (!canViewModule(role, 'audit')) return { items: [], count: 0, page, pageSize };
      const data = await apiJson<unknown>(
        `/api/v1/admin/audit/?page=${page}&page_size=${pageSize}`,
      );
      return parsePage<AuditEntry, AuditEntry>(data, page, pageSize, (a) => a);
    }, async () => sliceMock(await mockAdminRepository.audit(role), page, pageSize)),

  audit: (role: AdminRole) =>
    withApiFallback(async () => {
      if (!canViewModule(role, 'audit')) return [];
      const data = await apiJson<unknown>('/api/v1/admin/audit/');
      return asList<AuditEntry>(data);
    }, async () => mockAdminRepository.audit(role)),

  prayerSettings: (role: AdminRole) =>
    withApiFallback(async () => {
      if (!canViewModule(role, 'settings')) return null;
      return (await settingsComposite()).prayer;
    }, () => mockAdminRepository.prayerSettings(role)),

  bankDetails: (role: AdminRole) =>
    withApiFallback(async () => {
      if (!canViewModule(role, 'settings')) return null;
      return (await settingsComposite()).bankDetails;
    }, () => mockAdminRepository.bankDetails(role)),

  settings: (role: AdminRole) =>
    withApiFallback(async () => {
      if (!canViewModule(role, 'settings')) return null;
      const c = await settingsComposite();
      return { publishTotals: c.publishTotals, officeNote: c.officeNote };
    }, async () => mockAdminRepository.settings(role)),
};

/** Convenience for pages: did this role get blocked from a module? */
export function moduleBlocked(role: AdminRole, module: Parameters<typeof canViewModule>[1]) {
  return !canViewModule(role, module);
}
