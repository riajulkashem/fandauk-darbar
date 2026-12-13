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
  recentLedger: LedgerEntry[];
  recentAudit: AuditEntry[];
  recentFinanceAudit: AuditEntry[];
}

export const adminRepository = {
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

/** Convenience for pages: did this role get blocked from a module? */
export function moduleBlocked(role: AdminRole, module: Parameters<typeof canViewModule>[1]) {
  return !canViewModule(role, module);
}
