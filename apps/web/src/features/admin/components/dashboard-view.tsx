import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import {
  AlertTriangle,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  Clock,
  Heart,
  Hourglass,
  Inbox,
  ReceiptText,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { VerifyTag } from '@/components/ui/verify-tag';
import {
  DEMO_STAFF_BY_ROLE,
  canViewFinance,
} from '../access';
import { MonthlyFlowChart } from './dashboard-chart';
import { ReviewActions } from './review-actions';
import {
  SectionCard,
  StatCard,
  StatusChip,
  TableWrap,
  type ChipTone,
} from './admin-ui';
import { adminRepository } from '../repository';
import { getCurrentAdminUser } from '../session';
import type { AdminRole, FundId } from '../types';
import type { Locale } from '@/i18n/routing';
import { formatDate, formatMoney, formatMonthYear } from '@/lib/format';
import { pickLocalized, withLocale } from '@/lib/utils';

/**
 * Role-organised dashboard (PRD "Users and access"): each role gets the
 * workbench for its primary job — super admin oversight, accountant
 * finance queue, editor publishing queue, donor's own records. Data is
 * role-scoped by the repository, so e.g. the editor view never receives
 * money figures at all.
 */

interface QueueRow {
  key: string;
  chip: string;
  tone: ChipTone;
  title: string;
  meta: string;
  href: string;
  viewLabel: string;
}

function QueueList({ rows, emptyLabel }: { rows: QueueRow[]; emptyLabel: string }) {
  if (rows.length === 0) {
    return <p className="py-3 text-sm" style={{ color: 'var(--adm-mute)' }}>{emptyLabel}</p>;
  }
  return (
    <ul className="divide-y divide-[var(--adm-line)]">
      {rows.map((r) => (
        <li key={r.key} className="flex items-center gap-3 py-3">
          <StatusChip label={r.chip} tone={r.tone} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-semibold">{r.title}</p>
            <p className="truncate text-[12px]" style={{ color: 'var(--adm-mute)' }}>{r.meta}</p>
          </div>
          <Link href={r.href} className="btn-soft flex-none !px-3 !py-1.5 !text-[12px]">
            {r.viewLabel}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function SnapshotRows({ rows }: { rows: Array<{ label: string; value: string }> }) {
  return (
    <dl className="divide-y divide-[var(--adm-line)]">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
          <dt style={{ color: 'var(--adm-mute)' }}>{r.label}</dt>
          <dd className="font-bold tabular-nums">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export async function DashboardView({
  locale,
  role,
}: {
  locale: Locale;
  role: AdminRole;
}) {
  const t = await getTranslations({ locale, namespace: 'admin' });
  const purposes = await getTranslations({ locale, namespace: 'donations.purposes' });
  const mahfilT = await getTranslations({ locale, namespace: 'mahfilPage' });
  const d = await adminRepository.dashboard(role);
  const finance = canViewFinance(role);
  const meUser = await getCurrentAdminUser();
  const me = DEMO_STAFF_BY_ROLE[role];
  const meName = meUser.name
    ? pickLocalized(meUser.name, locale)
    : pickLocalized(me.name, locale);
  const taka = (n: number) => `৳ ${formatMoney(locale, n)}`;
  const dISO = (iso: string) => formatDate(locale, new Date(`${iso}T00:00:00+06:00`));
  const fundLabel = (f: FundId) => (f === 'safar' ? t('sourceTypes.safar') : purposes(f));
  const viewAll = t('actions.view');
  const emptyQueue = t('dashboard.emptyQueue');

  const fundBalances = (
    <SectionCard title={t('dashboard.fundsTitle')}>
      <ul className="space-y-3.5">
        {d.funds.map((f) => {
          const maxAbs = Math.max(1, ...d.funds.map((x) => Math.abs(x.balance)));
          const pct = Math.max(4, Math.round((Math.abs(f.balance) / maxAbs) * 100));
          return (
            <li key={f.fund}>
              <div className="mb-1 flex items-baseline justify-between gap-3 text-[13px]">
                <span className="font-semibold">{fundLabel(f.fund)}</span>
                <span className="font-bold tabular-nums" style={{ color: f.balance < 0 ? '#b23a28' : undefined }}>
                  {taka(f.balance)}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#eef2f1]">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${pct}%`, background: f.balance < 0 ? '#d97706' : '#12805c' }}
                />
              </div>
              <p className="mt-1 text-[11.5px] tabular-nums" style={{ color: 'var(--adm-mute)' }}>
                {t('status.income')} {taka(f.income)}, {t('status.expense')} {taka(f.expense)}
              </p>
            </li>
          );
        })}
      </ul>
    </SectionCard>
  );

  const monthlyChart = finance ? (
    <SectionCard title={t('dashboard.monthlyFlow')}>
      <MonthlyFlowChart
        locale={locale}
        series={d.monthlySeries}
        incomeLabel={t('status.income')}
        expenseLabel={t('status.expense')}
      />
    </SectionCard>
  ) : null;

  const recentAuditList = (title: string, entries: typeof d.recentAudit) =>
    entries.length > 0 ? (
      <SectionCard title={title}>
        <ul className="divide-y divide-[var(--adm-line)]">
          {entries.map((a) => {
            const actor = a.actorName ?? adminRepository.staffName(a.actorId);
            return (
              <li key={a.id} className="py-2.5">
                <p className="text-[13px] font-semibold">{pickLocalized(a.action, locale)}</p>
                <p className="text-[12px]" style={{ color: 'var(--adm-mute)' }}>
                  {actor ? pickLocalized(actor, locale) : a.actorId} ·{' '}
                  {pickLocalized(a.target, locale)}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-[11.5px]" style={{ color: 'var(--adm-mute)' }}>
                  <Clock size={12} /> {formatDate(locale, new Date(a.atISO))}
                </p>
              </li>
            );
          })}
        </ul>
      </SectionCard>
    ) : null;

  // KPI trend context: previous-month comparison + sparklines (repository-computed)
  const prevMonthLabel = d.prevMonth
    ? formatMonthYear(locale, new Date(`${d.prevMonth.month}-15T00:00:00+06:00`))
    : '';
  const deltaText = (pct: number | null) =>
    pct == null
      ? undefined
      : `${formatMoney(locale, Math.abs(pct))}%, ${t('dashboard.vsPrevMonth', { month: prevMonthLabel })}`;
  const incomeSpark = d.monthlySeries.map((m) => m.income);
  const expenseSpark = d.monthlySeries.map((m) => m.expense);
  const monthNet = d.monthIncome - d.monthExpense;

  const financeAlerts =
    finance && d.negativeFunds.length > 0 ? (
      <div className="mb-6 space-y-2">
        {d.negativeFunds.map((f) => (
          <div
            key={f.fund}
            className="flex flex-wrap items-center gap-3 rounded-xl border border-[#f5c6bd] bg-[#fdecea] px-4 py-3 text-[13px] font-semibold text-[#8f2d1d]"
            role="alert"
          >
            <AlertTriangle size={16} className="flex-none" aria-hidden="true" />
            <span>{t('dashboard.negativeFundAlert', { fund: fundLabel(f.fund), amount: taka(f.balance) })}</span>
            <Link href={withLocale(locale, '/admin/accounts')} className="btn-soft ml-auto !px-3 !py-1.5 !text-[12px]">
              {t('nav.accounts')}
            </Link>
          </div>
        ))}
      </div>
    ) : null;

  const signedInLine = (
    <p className="mb-6 text-sm" style={{ color: 'var(--adm-mute)' }}>
      {t('signedInAs')}:{' '}
      <strong className="font-semibold text-[var(--adm-ink)]">{meName}</strong>{' '}
      — {t(`roles.${role}`)}
    </p>
  );

  /* ---------------- Super admin: oversight command center ---------------- */
  if (role === 'super_admin') {
    const donations = (await adminRepository.donations(role)).filter((x) => x.status === 'pending');
    const inbox = (await adminRepository.inbox(role)).filter((i) => i.status === 'pending' || i.status === 'new');
    const bookings = (await adminRepository.bookings(role)).filter((b) => b.status === 'pending');
    const users = await adminRepository.users(role);
    const settings = await adminRepository.settings(role);
    const prayer = await adminRepository.prayerSettings(role);

    const attention: QueueRow[] = [
      ...donations.map(
        (x): QueueRow => ({
          key: `don-${x.id}`,
          chip: t('status.pendingVerification'),
          tone: 'warn',
          title: `${purposes(x.purpose)}, ${taka(x.amount)}`,
          meta: `${x.anonymous || !x.donorName ? t('status.anonymous') : pickLocalized(x.donorName, locale)} — ${dISO(x.dateISO)}`,
          href: withLocale(locale, '/admin/donations'),
          viewLabel: viewAll,
        }),
      ),
      ...bookings.map(
        (b): QueueRow => ({
          key: `bk-${b.id}`,
          chip: t('mahfilAdmin.bookingsTitle'),
          tone: 'gold',
          title: pickLocalized(b.title, locale),
          meta: `${pickLocalized(b.requester, locale)} — ${dISO(b.dateISO)}`,
          href: withLocale(locale, '/admin/mahfil'),
          viewLabel: viewAll,
        }),
      ),
      ...inbox.map(
        (i): QueueRow => ({
          key: `in-${i.id}`,
          chip: t(`inbox.kinds.${i.kind}`),
          tone: 'ok',
          title: pickLocalized(i.title, locale),
          meta: `${pickLocalized(i.requester, locale)} — ${dISO(i.dateISO)}`,
          href: withLocale(locale, '/admin/inbox'),
          viewLabel: viewAll,
        }),
      ),
    ];

    const activeUsers = users.filter((u) => u.status === 'active').length;

    return (
      <>
        {signedInLine}
        {financeAlerts}
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label={t('dashboard.incomeTotal')} value={taka(d.totalIncome)} period={t('dashboard.periodAllTime')} hint={t('dashboard.methodShort')} spark={incomeSpark} sparkTone="good" href={withLocale(locale, '/admin/accounts')} icon={<TrendingUp size={20} />} tone="emerald" />
          <StatCard label={t('dashboard.expenseTotal')} value={taka(d.totalExpense)} period={t('dashboard.periodAllTime')} hint={t('dashboard.methodShort')} spark={expenseSpark} sparkTone="warn" href={withLocale(locale, '/admin/accounts')} icon={<TrendingDown size={20} />} tone="amber" />
          <StatCard
            label={t('dashboard.balanceTotal')}
            value={taka(d.balance)}
            period={t('dashboard.periodAllTime')}
            hint={t('dashboard.methodShort')}
            delta={`${t('dashboard.monthNet')}: ${monthNet >= 0 ? '+' : '−'}${taka(Math.abs(monthNet))}`}
            deltaDir={monthNet >= 0 ? 'up' : 'down'}
            deltaTone={monthNet >= 0 ? 'good' : 'bad'}
            spark={d.balanceSeries}
            sparkTone={d.balance >= 0 ? 'good' : 'bad'}
            href={withLocale(locale, '/admin/accounts')}
            icon={<Wallet size={20} />}
            tone="gold"
          />
          <StatCard label={t('dashboard.pendingVerification')} value={formatMoney(locale, d.pendingDonations)} hint={`${taka(d.pendingDonationAmount)}, ${t('dashboard.pendingReviews')}: ${formatMoney(locale, d.pendingInbox + d.pendingBookings)}`} href={withLocale(locale, '/admin/donations')} alert={d.pendingDonations > 0} icon={<Hourglass size={20} />} tone="amber" />
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {monthlyChart}
            <SectionCard title={t('dashboard.attentionTitle')}>
              <QueueList rows={attention} emptyLabel={emptyQueue} />
            </SectionCard>
          </div>
          <div className="space-y-6">
            {fundBalances}
            <SectionCard title={t('dashboard.systemStatus')}>
              <SnapshotRows
                rows={[
                  {
                    label: `${t('nav.users')}, ${t('status.active')}`,
                    value: `${formatMoney(locale, activeUsers)} / ${formatMoney(locale, users.length)}`,
                  },
                  ...(prayer && prayer.nisab.goldPerGram != null
                    ? [{ label: t('settings.goldPerGram'), value: taka(prayer.nisab.goldPerGram) }]
                    : []),
                  // SMTP health: failed transactional emails in the last
                  // 7 days (receipts, OTP codes, review outcomes).
                  ...(d.failedEmails7d
                    ? [{ label: t('dashboard.failedEmails'), value: formatMoney(locale, d.failedEmails7d) }]
                    : []),
                ]}
              />
              {prayer?.nisab.verify ? <VerifyTag locale={locale} /> : null}
              <p className="mt-3 flex items-center justify-between gap-3 text-[13px]">
                <span style={{ color: 'var(--adm-mute)' }}>{t('settings.publishTotals')}</span>
                <StatusChip label={t(settings?.publishTotals ? 'status.on' : 'status.off')} tone={settings?.publishTotals ? 'ok' : 'neutral'} />
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={withLocale(locale, '/admin/users')} className="btn-soft !px-3 !py-1.5 !text-[12px]">
                  {t('nav.users')}
                </Link>
                <Link href={withLocale(locale, '/admin/settings')} className="btn-soft !px-3 !py-1.5 !text-[12px]">
                  {t('nav.settings')}
                </Link>
              </div>
            </SectionCard>
            {recentAuditList(t('dashboard.recentAudit'), d.recentAudit)}
          </div>
        </div>
      </>
    );
  }

  /* ---------------- Accountant: finance workbench ---------------- */
  if (role === 'accountant') {
    const pending = (await adminRepository.donations(role)).filter((x) => x.status === 'pending');
    const institutions = (await adminRepository.institutions(role)).filter((r) => r.finance);
    const monthLabel = d.latestMonth
      ? formatDate(locale, new Date(`${d.latestMonth}-15T00:00:00+06:00`))
      : '';

    return (
      <>
        {signedInLine}
        {financeAlerts}
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label={t('institutions.incomeMonth')}
            value={taka(d.monthIncome)}
            period={monthLabel}
            hint={t('dashboard.methodMonth')}
            delta={deltaText(d.incomeDeltaPct)}
            deltaDir={d.incomeDeltaPct != null && d.incomeDeltaPct < 0 ? 'down' : 'up'}
            deltaTone={d.incomeDeltaPct != null && d.incomeDeltaPct < 0 ? 'bad' : 'good'}
            spark={incomeSpark}
            sparkTone={d.incomeDeltaPct != null && d.incomeDeltaPct < 0 ? 'bad' : 'good'}
            href={withLocale(locale, '/admin/accounts')}
            icon={<TrendingUp size={20} />}
            tone="emerald"
          />
          <StatCard
            label={t('institutions.expenseMonth')}
            value={taka(d.monthExpense)}
            period={monthLabel}
            hint={t('dashboard.methodMonth')}
            delta={deltaText(d.expenseDeltaPct)}
            deltaDir={d.expenseDeltaPct != null && d.expenseDeltaPct < 0 ? 'down' : 'up'}
            deltaTone={d.expenseDeltaPct != null && d.expenseDeltaPct > 0 ? 'bad' : 'good'}
            spark={expenseSpark}
            sparkTone={d.expenseDeltaPct != null && d.expenseDeltaPct > 0 ? 'bad' : 'good'}
            href={withLocale(locale, '/admin/accounts')}
            icon={<TrendingDown size={20} />}
            tone="amber"
          />
          <StatCard
            label={t('dashboard.balanceTotal')}
            value={taka(d.balance)}
            period={t('dashboard.periodAllTime')}
            hint={t('dashboard.methodShort')}
            delta={`${t('dashboard.monthNet')}: ${monthNet >= 0 ? '+' : '−'}${taka(Math.abs(monthNet))}`}
            deltaDir={monthNet >= 0 ? 'up' : 'down'}
            deltaTone={monthNet >= 0 ? 'good' : 'bad'}
            spark={d.balanceSeries}
            sparkTone={d.balance >= 0 ? 'good' : 'bad'}
            href={withLocale(locale, '/admin/accounts')}
            icon={<Wallet size={20} />}
            tone="gold"
          />
          <StatCard label={t('dashboard.pendingVerification')} value={formatMoney(locale, d.pendingDonations)} hint={`${taka(d.pendingDonationAmount)}, ${t('status.pendingVerification')}`} href={withLocale(locale, '/admin/donations')} alert={d.pendingDonations > 0} icon={<Hourglass size={20} />} tone="amber" />
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {monthlyChart}
            <SectionCard
              title={t('dashboard.verificationQueue')}
              actions={
                <Link href={withLocale(locale, '/admin/donations')} className="btn-line !px-3 !py-1.5 !text-[12px]">
                  {t('nav.donations')}
                </Link>
              }
            >
              {pending.length === 0 ? (
                <p className="py-3 text-sm" style={{ color: 'var(--adm-mute)' }}>{emptyQueue}</p>
              ) : (
                <TableWrap>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>{t('donations.colDonor')}</th>
                        <th>{t('donations.colPurpose')}</th>
                        <th>{t('donations.colAmount')}</th>
                        <th>{t('donations.colDate')}</th>
                        <th aria-label={t('actions.verifyPost')} />
                      </tr>
                    </thead>
                    <tbody>
                      {pending.map((x) => (
                        <tr key={x.id} data-status={x.status}>
                          <td className="font-semibold">
                            {x.anonymous || !x.donorName ? (
                              <span className="italic" style={{ color: 'var(--adm-mute)' }}>{t('status.anonymous')}</span>
                            ) : (
                              pickLocalized(x.donorName, locale)
                            )}
                          </td>
                          <td>{purposes(x.purpose)}</td>
                          <td className="font-bold tabular-nums">{taka(x.amount)}</td>
                          <td className="whitespace-nowrap">{dISO(x.dateISO)}</td>
                          <td>
                            <ReviewActions
                              kind="verified"
                              primaryLabelKey="verifyPost"
                              endpoint={`/donations/donations/${x.id}/verify/`}
                              rejectEndpoint={`/donations/donations/${x.id}/reject/`}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              )}
            </SectionCard>
          </div>

          <div className="space-y-6">
            {fundBalances}
            <SectionCard title={t('institutions.financeTitle')}>
              <SnapshotRows
                rows={institutions.flatMap(({ institution, finance: f }) =>
                  f
                    ? [
                        {
                          label: pickLocalized(institution.name, locale),
                          value: `${taka(f.incomeMonth)} / ${taka(f.expenseMonth)}`,
                        },
                      ]
                    : [],
                )}
              />
              <p className="mt-3 text-[12px] leading-5" style={{ color: 'var(--adm-mute)' }}>
                {t('institutions.postedNote')}
              </p>
            </SectionCard>
            {recentAuditList(t('dashboard.financeActivity'), d.recentFinanceAudit)}
          </div>
        </div>
      </>
    );
  }

  /* ---------------- Content editor: publishing workbench ---------------- */
  if (role === 'content_editor') {
    const inboxPending = (await adminRepository.inbox(role)).filter(
      (i) => i.status === 'pending' || i.status === 'new',
    );
    const bookingsPending = (await adminRepository.bookings(role)).filter((b) => b.status === 'pending');
    const allMahfils = await adminRepository.mahfils();
    const mahfils = allMahfils
      .filter((m) => m.status !== 'completed')
      .sort((a, b) => a.dateISO.localeCompare(b.dateISO))
      .slice(0, 4);
    const requestedSlots = allMahfils.filter((m) => m.status === 'requested').length;
    const oldestPending = [...inboxPending].sort((a, b) =>
      a.dateISO.localeCompare(b.dateISO),
    )[0];
    const oldestBooking = [...bookingsPending].sort((a, b) =>
      a.dateISO.localeCompare(b.dateISO),
    )[0];
    const pages = await adminRepository.contentPages(role);
    const notices = await adminRepository.notices(role);
    const albums = await adminRepository.albums(role);
    const consentMedia = albums.reduce(
      (s, a) => s + a.media.filter((m) => m.guardianConsent).length,
      0,
    );
    const newMessages = (await adminRepository.inbox(role)).filter(
      (i) => i.kind === 'contact' && i.status === 'new',
    ).length;

    const reviewRows: QueueRow[] = inboxPending.map((i) => ({
      key: i.id,
      chip: t(`inbox.kinds.${i.kind}`),
      tone: 'gold',
      title: pickLocalized(i.title, locale),
      meta: `${pickLocalized(i.requester, locale)} — ${dISO(i.dateISO)}`,
      href: withLocale(locale, '/admin/inbox'),
      viewLabel: viewAll,
    }));

    const slotTone = { open: 'ok', requested: 'warn', booked: 'gold', completed: 'neutral' } as const;

    return (
      <>
        {signedInLine}
        {d.pendingInbox >= 5 ? (
          <div
            className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-[#f2dcb2] bg-[#fdf3e0] px-4 py-3 text-[13px] font-semibold text-[#7a4a08]"
            role="alert"
          >
            <AlertTriangle size={16} className="flex-none" aria-hidden="true" />
            <span>{t('dashboard.reviewBacklog', { count: formatMoney(locale, d.pendingInbox) })}</span>
            <Link href={withLocale(locale, '/admin/inbox')} className="btn-soft ml-auto !px-3 !py-1.5 !text-[12px]">
              {t('nav.inbox')}
            </Link>
          </div>
        ) : null}
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label={t('dashboard.pendingReviews')} value={formatMoney(locale, d.pendingInbox)} hint={oldestPending ? `${t('dashboard.oldestPending')}: ${dISO(oldestPending.dateISO)}` : undefined} href={withLocale(locale, '/admin/inbox')} alert={d.pendingInbox > 0} icon={<Inbox size={20} />} tone="amber" />
          <StatCard label={t('dashboard.pendingBookings')} value={formatMoney(locale, d.pendingBookings)} hint={oldestBooking ? `${t('dashboard.oldestPending')}: ${dISO(oldestBooking.dateISO)}` : undefined} href={withLocale(locale, '/admin/mahfil')} alert={d.pendingBookings > 0} icon={<CalendarCheck size={20} />} tone="sky" />
          <StatCard label={t('dashboard.openSlots')} value={formatMoney(locale, d.openSlots)} hint={`${formatMoney(locale, requestedSlots)} ${mahfilT('status.requested')}`} href={withLocale(locale, '/admin/mahfil')} icon={<CalendarClock size={20} />} tone="emerald" />
          <StatCard label={t('dashboard.upcomingMahfils')} value={formatMoney(locale, d.upcomingMahfils)} hint={t('dashboard.contentNote')} href={withLocale(locale, '/admin/mahfil')} icon={<CalendarDays size={20} />} tone="gold" />
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <SectionCard
              title={t('dashboard.reviewQueue')}
              actions={
                <Link href={withLocale(locale, '/admin/inbox')} className="btn-line !px-3 !py-1.5 !text-[12px]">
                  {t('nav.inbox')}
                </Link>
              }
            >
              <QueueList rows={reviewRows} emptyLabel={emptyQueue} />
            </SectionCard>

            <SectionCard title={t('dashboard.bookingQueue')}>
              {bookingsPending.length === 0 ? (
                <p className="py-3 text-sm" style={{ color: 'var(--adm-mute)' }}>{emptyQueue}</p>
              ) : (
                <ul className="divide-y divide-[var(--adm-line)]">
                  {bookingsPending.map((b) => (
                    <li key={b.id} className="flex flex-wrap items-center gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] font-semibold">
                          {pickLocalized(b.title, locale)}{' '}
                          <span className="font-normal" style={{ color: 'var(--adm-mute)' }}>· {dISO(b.dateISO)}</span>
                        </p>
                        <p className="text-[12px]" style={{ color: 'var(--adm-mute)' }}>
                          {pickLocalized(b.requester, locale)}, {pickLocalized(b.eventType, locale)} ·{' '}
                          {b.expectedAttendees}
                        </p>
                      </div>
                      <ReviewActions
                        kind="confirmed"
                        primaryLabelKey="confirm"
                        endpoint={`/mahfil/bookings/${b.id}/confirm/`}
                        rejectEndpoint={`/mahfil/bookings/${b.id}/reject/`}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>

          <div className="space-y-6">
            <SectionCard title={t('mahfilAdmin.scheduleTitle')}>
              <ul className="divide-y divide-[var(--adm-line)]">
                {mahfils.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold">{pickLocalized(m.title, locale)}</p>
                      <p className="text-[12px]" style={{ color: 'var(--adm-mute)' }}>
                        {dISO(m.dateISO)}, {pickLocalized(m.venue, locale)}
                      </p>
                    </div>
                    <StatusChip label={mahfilT(`status.${m.status}`)} tone={slotTone[m.status]} />
                  </li>
                ))}
              </ul>
              <Link href={withLocale(locale, '/admin/mahfil')} className="btn-soft mt-4 inline-flex !px-3 !py-1.5 !text-[12px]">
                {t('nav.mahfil')}
              </Link>
            </SectionCard>

            <SectionCard title={t('dashboard.contentSnapshot')}>
              <SnapshotRows
                rows={[
                  {
                    label: t('content.pagesTitle'),
                    value: `${formatMoney(locale, pages.filter((p) => p.status === 'published').length)} ${t('status.published')}, ${formatMoney(locale, pages.filter((p) => p.status === 'draft').length)} ${t('status.draft')}`,
                  },
                  { label: t('content.noticesTitle'), value: formatMoney(locale, notices.length) },
                  {
                    label: t('content.galleryTitle'),
                    value: `${formatMoney(locale, albums.length)}, ${formatMoney(locale, consentMedia)} ${t('status.consentYes')}`,
                  },
                  { label: t('inbox.kinds.contact'), value: formatMoney(locale, newMessages) },
                ]}
              />
              <Link href={withLocale(locale, '/admin/content')} className="btn-soft mt-4 inline-flex !px-3 !py-1.5 !text-[12px]">
                {t('nav.content')}
              </Link>
            </SectionCard>
          </div>
        </div>
      </>
    );
  }

  /* ---------------- Donor/member: own records preview ---------------- */
  const ownDonations = await adminRepository.donations(role);
  const ownPerson = (await adminRepository.persons(role))[0];
  const projects = await adminRepository.complexProjects();
  const kindTone: Record<string, ChipTone> = { lifetime: 'gold', donor: 'ok', complex: 'neutral' };

  return (
    <>
      {signedInLine}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label={t('dashboard.myTotal')} value={taka(d.myTotalGiven)} hint={t('dashboard.methodVerified')} href={withLocale(locale, '/account/donations')} icon={<Heart size={20} />} tone="gold" />
        <StatCard label={t('dashboard.myDonations')} value={formatMoney(locale, d.myDonationCount)} hint={t('dashboard.methodVerified')} href={withLocale(locale, '/account/donations')} icon={<ReceiptText size={20} />} tone="emerald" />
        <StatCard label={t('dashboard.openSlots')} value={formatMoney(locale, d.openSlots)} href={withLocale(locale, '/mahfil')} icon={<CalendarClock size={20} />} tone="sky" />
        <StatCard label={t('dashboard.upcomingMahfils')} value={formatMoney(locale, d.upcomingMahfils)} href={withLocale(locale, '/mahfil')} icon={<CalendarDays size={20} />} tone="amber" />
      </div>
      <p className="mb-6 text-sm leading-6" style={{ color: 'var(--adm-mute)' }}>
        {t('dashboard.donorNote')}
      </p>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SectionCard title={t('dashboard.myRecentDonations')}>
            <TableWrap>
              <table className="tbl">
                <thead>
                  <tr>
                    <th>{t('donations.colDate')}</th>
                    <th>{t('donations.colPurpose')}</th>
                    <th>{t('donations.colAmount')}</th>
                    <th>{t('donations.colStatus')}</th>
                  </tr>
                </thead>
                <tbody>
                  {ownDonations.map((x) => (
                    <tr key={x.id} data-status={x.status}>
                      <td className="whitespace-nowrap">{dISO(x.dateISO)}</td>
                      <td>
                        {purposes(x.purpose)}
                        {x.receiptNo ? (
                          <span className="block text-[12px]" style={{ color: 'var(--adm-mute)' }}>{x.receiptNo}</span>
                        ) : null}
                      </td>
                      <td className="font-bold tabular-nums">{taka(x.amount)}</td>
                      <td>
                        <StatusChip
                          label={t(
                            x.status === 'verified'
                              ? 'status.verified'
                              : x.status === 'pending'
                                ? 'status.pendingVerification'
                                : 'status.failed',
                          )}
                          tone={x.status === 'verified' ? 'ok' : x.status === 'pending' ? 'warn' : 'err'}
                        />
                      </td>
                    </tr>
                      ))}
                </tbody>
              </table>
            </TableWrap>
          </SectionCard>
        </div>

        <SectionCard title={t('dashboard.myMemberships')}>
          {ownPerson ? (
            <>
              <div className="flex flex-wrap gap-1.5">
                {ownPerson.kinds.map((k) => (
                  <StatusChip key={k} label={t(`members.kinds.${k}`)} tone={kindTone[k]} />
                ))}
              </div>
              {ownPerson.projectIds.length > 0 ? (
                <ul className="mt-4 space-y-1.5 text-[13px]">
                  {ownPerson.projectIds.map((id) => {
                    const p = projects.find((pr) => pr.id === id);
                    return <li key={id}>· {p ? pickLocalized(p.name, locale) : id}</li>;
                  })}
                </ul>
              ) : null}
              <SnapshotRows
                rows={[
                  { label: t('members.colVillage'), value: pickLocalized(ownPerson.village, locale) },
                  { label: t('members.colMobile'), value: ownPerson.mobile },
                ]}
              />
            </>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={withLocale(locale, '/account/donations')} className="btn-gold !px-3 !py-1.5 !text-[12px]">
              {viewAll}, {t('nav.donations')}
            </Link>
            <span className="inline-flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--adm-mute)' }}>
              <Users size={14} /> {t('dashboard.donorNote')}
            </span>
          </div>
        </SectionCard>
      </div>
    </>
  );
}
