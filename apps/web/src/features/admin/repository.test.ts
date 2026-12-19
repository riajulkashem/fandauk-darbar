import { describe, expect, it } from 'vitest';

import {
  canViewFinance,
  canViewModule,
  dashboardPathForRole,
  dashboardPathForStoredRole,
  roleForDemoEmail,
} from './access';
import { demoDonations, demoLedger } from './mock';
import { adminRepository, fundSummaries, totalGivenBy } from './repository';

/**
 * Demo-data invariants: account totals are computed from ledger rows
 * (PRD success criteria), and each role only receives the data its
 * module visibility allows.
 */
describe('login redirect by role', () => {
  it('staff roles land on /admin, donors on /account', () => {
    expect(dashboardPathForRole('super_admin')).toBe('/admin');
    expect(dashboardPathForRole('accountant')).toBe('/admin');
    expect(dashboardPathForRole('content_editor')).toBe('/admin');
    expect(dashboardPathForRole('donor_member')).toBe('/account');
  });

  it('stored-role redirect defaults safely to /account', () => {
    expect(dashboardPathForStoredRole('super_admin')).toBe('/admin');
    expect(dashboardPathForStoredRole('accountant')).toBe('/admin');
    expect(dashboardPathForStoredRole('editor')).toBe('/account'); // not a role value
    expect(dashboardPathForStoredRole('donor_member')).toBe('/account');
    expect(dashboardPathForStoredRole(undefined)).toBe('/account');
    expect(dashboardPathForStoredRole(null)).toBe('/account');
  });

  it('demo staff emails map to their roles (mock mode)', () => {
    expect(roleForDemoEmail('super@demo.fandauk.local')).toBe('super_admin');
    expect(roleForDemoEmail('accountant@demo.fandauk.local')).toBe('accountant');
    expect(roleForDemoEmail('editor@demo.fandauk.local')).toBe('content_editor');
    expect(roleForDemoEmail('abdullah.murid@example.com')).toBe('donor_member');
    expect(
      dashboardPathForRole(roleForDemoEmail('super@demo.fandauk.local')),
    ).toBe('/admin');
  });
});

describe('admin demo repository', () => {
  it('fund summaries match the ledger rows exactly', () => {
    const funds = fundSummaries(demoLedger);
    const income = demoLedger
      .filter((e) => e.kind === 'income')
      .reduce((s, e) => s + e.amount, 0);
    const expense = demoLedger
      .filter((e) => e.kind === 'expense')
      .reduce((s, e) => s + e.amount, 0);
    expect(funds.reduce((s, f) => s + f.income, 0)).toBe(income);
    expect(funds.reduce((s, f) => s + f.expense, 0)).toBe(expense);
    for (const f of funds) expect(f.balance).toBe(f.income - f.expense);
  });

  it('verified donations are posted, pending/failed are not', () => {
    for (const d of demoDonations) {
      expect(d.postedToLedger).toBe(d.status === 'verified');
    }
  });

  it('totalGivenBy counts only verified gifts', () => {
    expect(totalGivenBy('demo-donor')).toBeGreaterThan(0);
    expect(totalGivenBy('p-selim')).toBe(0); // his demo gift is still pending
  });

  it('accountant sees finance but not users/settings; editor the reverse', async () => {
    expect(canViewFinance('accountant')).toBe(true);
    expect(canViewModule('accountant', 'accounts')).toBe(true);
    expect(canViewModule('accountant', 'users')).toBe(false);
    expect(canViewModule('accountant', 'settings')).toBe(false);
    expect(canViewModule('accountant', 'content')).toBe(false);

    expect(canViewFinance('content_editor')).toBe(false);
    expect(canViewModule('content_editor', 'content')).toBe(true);
    expect(canViewModule('content_editor', 'mahfil')).toBe(true);
    expect(canViewModule('content_editor', 'accounts')).toBe(false);

    expect(await adminRepository.ledger('content_editor')).toEqual([]);
    expect((await adminRepository.ledger('accountant')).length).toBe(demoLedger.length);
    expect(await adminRepository.users('accountant')).toEqual([]);
    expect((await adminRepository.users('super_admin')).length).toBeGreaterThan(0);
  });

  it('donor_member preview is scoped to their own records only', async () => {
    const donations = await adminRepository.donations('donor_member');
    expect(donations.length).toBeGreaterThan(0);
    expect(
      donations.every((d) => d.personId === 'demo-donor'),
    ).toBe(true);
    expect(await adminRepository.persons('donor_member')).toHaveLength(1);
    expect(await adminRepository.ledger('donor_member')).toEqual([]);
  });

  it('monthly series and pending amounts are computed from source rows', async () => {
    const d = await adminRepository.dashboard('accountant');
    expect(d.monthlySeries.reduce((s, m) => s + m.income, 0)).toBe(d.totalIncome);
    expect(d.monthlySeries.reduce((s, m) => s + m.expense, 0)).toBe(d.totalExpense);
    expect(d.monthIncome + d.monthExpense).toBeGreaterThan(0);
    expect(d.latestMonth).toMatch(/^\d{4}-\d{2}$/);
    const pending = demoDonations.filter((x) => x.status === 'pending');
    expect(d.pendingDonationAmount).toBe(
      pending.reduce((s, x) => s + x.amount, 0),
    );
    expect(d.recentFinanceAudit.every((a) => a.kind === 'finance')).toBe(true);

    // MoM context + cumulative balance, consistent with the series
    expect(d.prevMonth?.month).toBe('2026-11');
    expect(d.incomeDeltaPct).toBe(
      Math.round(((d.monthIncome - d.prevMonth!.income) / d.prevMonth!.income) * 100),
    );
    expect(d.balanceSeries[d.balanceSeries.length - 1]).toBe(d.balance);
    expect(d.negativeFunds.length).toBeGreaterThan(0);

    const editor = await adminRepository.dashboard('content_editor');
    expect(editor.monthlySeries).toEqual([]);
    expect(editor.pendingDonationAmount).toBe(0);
    expect(editor.incomeDeltaPct).toBeNull();
    expect(editor.negativeFunds).toEqual([]);
    expect(editor.funds).toEqual([]);
  });

  it('anonymous donations carry no donor identity', () => {
    const anonymous = demoDonations.filter((d) => d.anonymous);
    expect(anonymous.length).toBeGreaterThan(0);
    for (const d of anonymous) {
      expect(d.personId).toBeNull();
      expect(d.donorName).toBeUndefined();
    }
  });
});
