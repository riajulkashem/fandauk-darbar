'use client';

/**
 * Donor dashboard + history — exact port of the template's
 * accountView(): greeting header, stat cells, jump-pills, fund bars,
 * recent/full tables (.tbl), CSV export, receipt modal rows.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import type { Locale } from '@/i18n/routing';
import { FUNDS } from '@/lib/template-data';
import { loc, tFmtDate, tMoney } from '@/lib/template';
import { Corners, StatCell, TemplateModal, dispCls } from '@/components/template/primitives';
import { TplIcon } from '@/components/template/tpl-icon';
import { fdsToast } from '@/components/template/toast';
import { AppSelect } from '@/components/ui/app-select';
import { DonationTicket, type TicketData } from '@/features/donations/components/donation-ticket';
import { withLocale } from '@/lib/utils';
import { SESSION_KEY, logoutSession } from '../session';
import {
  methodLabel,
  PURPOSE_LABELS,
  statusLabel,
  type FundKey,
} from '@/features/donations/fund-map';
import type { DonationPurposeId } from '@/features/donations/types';
import { API_ENABLED } from '@/lib/api';

/** Purpose-specific label when known (safar receipts must not say
 *  "Mahfil fund"); falls back to the template fund name. */
function fundName(d: { fund: FundKey; purpose?: DonationPurposeId }) {
  return d.purpose ? PURPOSE_LABELS[d.purpose] : FUNDS[d.fund].name;
}

export interface AccountRecord extends TicketData {
  receiptNo: string;
}

const FUND_KEYS = Object.keys(FUNDS) as FundKey[];

export function csvCell(value: unknown): string {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  return `"${s.replace(/"/g, '""')}"`;
}

function downloadCsv(records: AccountRecord[], locale: Locale) {
  const headers =
    locale === 'bn'
      ? ['রসিদ', 'তারিখ', 'তহবিল', 'পরিমাণ (৳)', 'মাধ্যম', 'অবস্থা']
      : ['Receipt', 'Date', 'Fund', 'Amount(BDT)', 'Method', 'Status'];
  const rows = [
    headers,
    ...records.map((d) => [
      d.id,
      d.dateISO,
      loc(fundName(d), locale),
      String(d.amount),
      methodLabel(d.method),
      statusLabel(d.status, locale),
    ]),
  ];
  const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n');
  const blob = new Blob(['\ufeff' + csv], {
    type: 'text/csv;charset=utf-8',
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'fandauk-donation-history.csv';
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  fdsToast(
    locale === 'bn' ? 'CSV ডাউনলোড হয়েছে' : 'CSV downloaded',
    'ok',
  );
}

export function AccountDashboard({
  locale,
  tab,
  donorName,
  email,
  membershipActive,
  records,
}: {
  locale: Locale;
  tab: 'overview' | 'donations';
  donorName: string;
  email: string;
  membershipActive: boolean;
  records: AccountRecord[];
}) {
  const L = (v: string | { bn: string; en: string }) => loc(v, locale);
  const router = useRouter();
  const [receipt, setReceipt] = useState<AccountRecord | null>(null);
  const [search, setSearch] = useState('');
  const [fundFilter, setFundFilter] = useState<string>('all');
  const [sort, setSort] = useState<string>('date-desc');
  const [displayEmail, setDisplayEmail] = useState(email);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { email?: string };
        // eslint-disable-next-line react-hooks/set-state-in-effect -- sync from localStorage on mount
        if (parsed.email) setDisplayEmail(parsed.email);
      }
    } catch {
      // fall back to the server-provided default
    }
  }, []);

  const total = records.reduce((s, d) => s + d.amount, 0);
  const yr = String(new Date().getFullYear());
  const yearTotal = records
    .filter((d) => d.dateISO.startsWith(yr))
    .reduce((s, d) => s + d.amount, 0);
  const fundTotals = FUND_KEYS.map((k) => ({
    k,
    v: records
      .filter((d) => d.fund === k)
      .reduce((s, d) => s + d.amount, 0),
  }));
  const maxF = Math.max(1, ...fundTotals.map((f) => f.v));

  const filtered = useMemo(() => {
    let list = records.slice();
    const q = search.trim().toLowerCase();
    if (q)
      list = list.filter((d) =>
        `${d.id} ${L(fundName(d))} ${d.method} ${tFmtDate(locale, d.dateISO)}`
          .toLowerCase()
          .includes(q),
      );
    if (fundFilter !== 'all')
      list = list.filter((d) => d.fund === fundFilter);
    const parts = sort.split('-');
    const a = parts[0];
    const b = parts[1];
    list.sort((x, y) => {
      const va = a === 'date' ? x.dateISO : x.amount;
      const vb = a === 'date' ? y.dateISO : y.amount;
      const r = va < vb ? -1 : va > vb ? 1 : 0;
      return b === 'asc' ? r : -r;
    });
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- L is a stable locale pick via loc()
  }, [records, search, fundFilter, sort, locale]);

  const logout = async () => {
    await logoutSession();
    fdsToast(
      locale === 'bn' ? 'লগআউট হয়েছে' : 'Signed out',
      'info',
    );
    router.push(withLocale(locale, '/login'));
  };

  const isDon = tab === 'donations';
  const recent = records.slice(0, 5);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 pb-20 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="chip cat-gold mb-2">
            <TplIcon name="star" size={13} />{' '}
            {L({ bn: 'খাদেম সদস্য', en: 'Khadim Member' })}
          </div>
          {!API_ENABLED ? (
            <span className="chip cat-gold mb-2 ml-2">
              {L({ bn: 'নমুনা তথ্য', en: 'Sample data' })}
            </span>
          ) : null}
          <h1 className={`${dispCls(locale)} text-3xl font-bold`}>
            {L({ bn: 'আসসালামু আলাইকুম,', en: 'Assalamu Alaikum,' })}{' '}
            {donorName}
          </h1>
          <div className="muted mt-1 text-[12.5px]">{displayEmail}</div>
        </div>
        <div className="flex gap-2.5">
          <Link href={withLocale(locale, '/donate')} className="btn-gold">
            <TplIcon name="heart" size={16} />{' '}
            {L({ bn: 'নতুন দান', en: 'New Donation' })}
          </Link>
          <button className="btn-soft" onClick={logout}>
            <TplIcon name="logout" size={16} />{' '}
            {L({ bn: 'লগআউট', en: 'Logout' })}
          </button>
        </div>
      </div>

      <div className="mb-8 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCell
          locale={locale}
          value={total}
          label={L({ bn: 'মোট দান (৳)', en: 'Total Given (৳)' })}
        />
        <StatCell
          locale={locale}
          value={records.length}
          label={L({ bn: 'দানের সংখ্যা', en: 'Donations' })}
        />
        <StatCell
          locale={locale}
          value={yearTotal}
          label={L({ bn: 'এই বছরে (৳)', en: 'This Year (৳)' })}
        />
        <StatCell
          locale={locale}
          value={membershipActive ? 1 : 0}
          label={L({
            bn: 'সক্রিয় সদস্যপদ',
            en: 'Active Membership',
          })}
        />
      </div>

      <div className="mb-6 flex gap-2">
        <Link
          href={withLocale(locale, '/account')}
          className={`jump-pill${!isDon ? ' on' : ''}`}
        >
          <TplIcon name="homeI" size={14} />{' '}
          {L({ bn: 'ওভারভিউ', en: 'Overview' })}
        </Link>
        <Link
          href={withLocale(locale, '/account/donations')}
          className={`jump-pill${isDon ? ' on' : ''}`}
        >
          <TplIcon name="file" size={14} />{' '}
          {L({ bn: 'দানের ইতিহাস', en: 'Donation History' })}
        </Link>
      </div>

      {!isDon ? (
        <div className="grid gap-6 lg:grid-cols-[.9fr_1.1fr]">
          <div className="glass relative h-fit rounded-3xl p-6">
            <Corners />
            <h3 className="mb-4 text-[15px] font-bold">
              {L({
                bn: 'তহবিলভিত্তিক অবদান',
                en: 'Contributions by Fund',
              })}
            </h3>
            {fundTotals.map((f) => {
              const pct = total ? Math.round((f.v / total) * 100) : 0;
              return (
                <div key={f.k} className="mb-4">
                  <div className="mb-1.5 flex justify-between text-[12.5px]">
                    <span className="font-semibold">
                      {L(FUNDS[f.k].name)}
                    </span>
                    <span className="gold-text font-bold">
                      {tMoney(locale, f.v)}{' '}
                      <span className="muted font-normal">
                        (
                        {locale === 'bn'
                          ? String(pct).replace(
                              /\d/g,
                              (d) => '০১২৩৪৫৬৭৮৯'[Number(d)],
                            )
                          : pct}
                        %)
                      </span>
                    </span>
                  </div>
                  <div className="bar-track">
                    <div
                      className={`bar-fill ${FUNDS[f.k].bar}`}
                      style={{
                        width: `${Math.round((f.v / maxF) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
            <div className="hairline my-4" />
            <button
              className="btn-line w-full !py-2.5 text-[13px]"
              onClick={() => downloadCsv(records, locale)}
            >
              <TplIcon name="dl" size={15} />{' '}
              {L({
                bn: 'ইতিহাস CSV ডাউনলোড',
                en: 'Download history CSV',
              })}
            </button>
          </div>

          <div className="glass relative overflow-hidden rounded-3xl p-6">
            <Corners />
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[15px] font-bold">
                {L({ bn: 'সাম্প্রতিক দান', en: 'Recent Donations' })}
              </h3>
              <Link
                href={withLocale(locale, '/account/donations')}
                className="btn-soft !px-3 !py-1.5 text-[12px]"
              >
                {L({ bn: 'সব দেখুন', en: 'View all' })}
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>{L({ bn: 'রসিদ', en: 'Receipt' })}</th>
                    <th>{L({ bn: 'তারিখ', en: 'Date' })}</th>
                    <th>{L({ bn: 'তহবিল', en: 'Fund' })}</th>
                    <th className="text-right">
                      {L({ bn: 'পরিমাণ', en: 'Amount' })}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((d) => (
                    <tr key={d.id} onClick={() => setReceipt(d)}>
                      <td className="gold-text font-bold">{d.id}</td>
                      <td className="whitespace-nowrap">
                        {tFmtDate(locale, d.dateISO)}
                      </td>
                      <td>{L(fundName(d))}</td>
                      <td className="text-right font-bold whitespace-nowrap">
                        {tMoney(locale, d.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="glass relative rounded-3xl p-6">
          <Corners />
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-[15px] font-bold">
              {L({
                bn: 'সম্পূর্ণ দান-ইতিহাস',
                en: 'Full Donation History',
              })}
            </h3>
            <button
              className="btn-line !py-2 text-[12.5px]"
              onClick={() => downloadCsv(records, locale)}
            >
              <TplIcon name="dl" size={14} /> CSV
            </button>
          </div>
          <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_180px_170px]">
            <div className="relative">
              <span className="muted absolute top-1/2 left-3 -translate-y-1/2">
                <TplIcon name="search" size={15} />
              </span>
              <input
                className="inp !pl-9"
                placeholder={L({
                  bn: 'রসিদ, তহবিল, মাধ্যম খুঁজুন…',
                  en: 'Search receipt, fund, method…',
                })}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <AppSelect
              value={fundFilter}
              onChange={setFundFilter}
              ariaLabel="fund"
              isSearchable={false}
              options={[
                { value: 'all', label: L({ bn: 'সব তহবিল', en: 'All funds' }) },
                ...FUND_KEYS.map((k) => ({ value: k, label: L(FUNDS[k].name) })),
              ]}
            />
            <AppSelect
              value={sort}
              onChange={setSort}
              ariaLabel="sort"
              isSearchable={false}
              options={[
                { value: 'date-desc', label: L({ bn: 'নতুন আগে', en: 'Newest first' }) },
                { value: 'date-asc', label: L({ bn: 'পুরনো আগে', en: 'Oldest first' }) },
                { value: 'amount-desc', label: L({ bn: 'বড় অঙ্ক আগে', en: 'Amount ↓' }) },
                { value: 'amount-asc', label: L({ bn: 'ছোট অঙ্ক আগে', en: 'Amount ↑' }) },
              ]}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>{L({ bn: 'রসিদ নং', en: 'Receipt No' })}</th>
                  <th>{L({ bn: 'তারিখ', en: 'Date' })}</th>
                  <th>{L({ bn: 'তহবিল', en: 'Fund' })}</th>
                  <th>{L({ bn: 'মাধ্যম', en: 'Method' })}</th>
                  <th className="text-right">
                    {L({ bn: 'পরিমাণ', en: 'Amount' })}
                  </th>
                  <th>{L({ bn: 'অবস্থা', en: 'Status' })}</th>
                </tr>
              </thead>
              <tbody id="hist-body">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="muted py-8 text-center">
                      {L({
                        bn: 'কোনো রেকর্ড পাওয়া যায়নি',
                        en: 'No records found',
                      })}
                    </td>
                  </tr>
                ) : (
                  filtered.map((d) => (
                    <tr key={d.id} onClick={() => setReceipt(d)}>
                      <td className="gold-text font-bold whitespace-nowrap">
                        {d.id}
                      </td>
                      <td className="whitespace-nowrap">
                        {tFmtDate(locale, d.dateISO)}
                      </td>
                      <td>{L(fundName(d))}</td>
                      <td className="whitespace-nowrap">{methodLabel(d.method)}</td>
                      <td className="text-right font-bold whitespace-nowrap">
                        {tMoney(locale, d.amount)}
                      </td>
                      <td>
                        <span className="chip cat-emer">{statusLabel(d.status, locale)}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <p className="muted mt-3 text-[11.5px]">
            {L({
              bn: 'যেকোনো সারিতে ক্লিক করলে পূর্ণ রসিদ খুলবে।',
              en: 'Click any row to open the full receipt.',
            })}
          </p>
        </div>
      )}

      <TemplateModal
        open={receipt !== null}
        onClose={() => setReceipt(null)}
        size="sm"
      >
        {receipt ? (
          <DonationTicket data={receipt} locale={locale} showActions />
        ) : null}
      </TemplateModal>
    </div>
  );
}
