import { getTranslations } from 'next-intl/server';
import {
  ExportLedgerButton,
  FundCreateForm,
  LedgerApproveButton,
  LedgerEntryForm,
  MonthlyReportButton,
  PeriodCloseForm,
} from '@/features/admin/components/admin-forms';
import { TableFilter } from '@/features/admin/components/table-filter';
import {
  AdminPageHeader,
  RestrictedPanel,
  SectionCard,
  StatCard,
  StatusChip,
  TableWrap,
} from '@/features/admin/components/admin-ui';
import { adminRepository, moduleBlocked } from '@/features/admin/repository';
import { getCurrentAdminRole } from '@/features/admin/session';
import type { Locale } from '@/i18n/routing';
import { formatDate, formatMoney } from '@/lib/format';
import { pickLocalized } from '@/lib/utils';
import type { FundId } from '@/features/admin/types';
import { TrendingDown, TrendingUp, Wallet } from 'lucide-react';

export default async function AdminAccountsPage({
  params,
}: PageProps<'/[locale]/admin/accounts'>) {
  const locale = (await params).locale as Locale;
  const role = await getCurrentAdminRole();
  const t = await getTranslations({ locale, namespace: 'admin' });

  if (moduleBlocked(role, 'accounts')) {
    return (
      <section>
        <AdminPageHeader title={t('accounts.title')} />
        <RestrictedPanel locale={locale} />
      </section>
    );
  }

  const purposes = await getTranslations({ locale, namespace: 'donations.purposes' });
  const entries = await adminRepository.ledger(role);
  const funds = await adminRepository.funds(role);
  const fundLabel = (f: FundId) =>
    f === 'safar' ? t('sourceTypes.safar') : purposes(f);
  const taka = (n: number) => `৳ ${formatMoney(locale, n)}`;
  const totalIncome = funds.reduce((s, f) => s + f.income, 0);
  const totalExpense = funds.reduce((s, f) => s + f.expense, 0);
  const dash = await adminRepository.dashboard(role);

  return (
    <section>
      <AdminPageHeader
        title={t('accounts.title')}
       
        actions={
          <>
            <ExportLedgerButton label={t('actions.exportDemo')} />
            <MonthlyReportButton label={t('dashboard.monthlyFlow')} />
            <LedgerEntryForm
              funds={funds.map((f) => ({ code: f.fund, label: fundLabel(f.fund) }))}
            />
          </>
        }
      />

      <div className="mb-6 grid grid-cols-3 gap-4">
        <StatCard label={t('status.income')} value={taka(totalIncome)} period={t('dashboard.periodAllTime')} hint={t('dashboard.methodShort')} spark={dash.monthlySeries.map((m) => m.income)} sparkTone="good" icon={<TrendingUp size={20} />} tone="emerald" />
        <StatCard label={t('status.expense')} value={taka(totalExpense)} period={t('dashboard.periodAllTime')} hint={t('dashboard.methodShort')} spark={dash.monthlySeries.map((m) => m.expense)} sparkTone="warn" icon={<TrendingDown size={20} />} tone="amber" />
        <StatCard label={t('dashboard.balanceTotal')} value={taka(totalIncome - totalExpense)} period={t('dashboard.periodAllTime')} hint={t('dashboard.methodShort')} spark={dash.balanceSeries} sparkTone={dash.balance >= 0 ? 'good' : 'bad'} icon={<Wallet size={20} />} tone="gold" />
      </div>

      <SectionCard title={t('dashboard.fundsTitle')}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {funds.map((f) => (
            <div key={f.fund} className="glass rounded-xl p-4">
              <p className="text-sm font-bold">{fundLabel(f.fund)}</p>
              <p className="mt-2 text-lg font-bold tabular-nums">{taka(f.balance)}</p>
              <p className="muted mt-1 text-[12px] tabular-nums">
                {t('status.income')} {taka(f.income)} · {t('status.expense')} {taka(f.expense)}
              </p>
            </div>
          ))}
        </div>
      </SectionCard>

      {role === 'super_admin' ? (
        <div className="mb-4 flex flex-wrap gap-2">
          <FundCreateForm />
          <PeriodCloseForm />
        </div>
      ) : null}

      <SectionCard title={t('accounts.title')}>
        <TableFilter
          statusOptions={[
            { value: 'income', label: t('status.income') },
            { value: 'expense', label: t('status.expense') },
          ]}
        >
          <TableWrap>
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t('accounts.colDate')}</th>
                  <th>{t('accounts.colFund')}</th>
                  <th>{t('accounts.colType')}</th>
                  <th>{t('accounts.colCategory')}</th>
                  <th>{t('accounts.colDescription')}</th>
                  <th>{t('accounts.colSource')}</th>
                  <th>{t('accounts.colRecordedBy')}</th>
                  <th>{t('accounts.colAmount')}</th>
                  <th>{t('content.status')}</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => {
                  const by = e.recordedByName ?? adminRepository.staffName(e.recordedById);
                  return (
                    <tr key={e.id} data-status={e.kind}>
                      <td className="whitespace-nowrap">
                        {formatDate(locale, new Date(`${e.dateISO}T00:00:00+06:00`))}
                      </td>
                      <td className="whitespace-nowrap font-semibold">{fundLabel(e.fund)}</td>
                      <td>
                        <StatusChip
                          label={t(e.kind === 'income' ? 'status.income' : 'status.expense')}
                          tone={e.kind === 'income' ? 'ok' : 'warn'}
                        />
                      </td>
                      <td>{pickLocalized(e.category, locale)}</td>
                      <td>
                        {pickLocalized(e.description, locale)}
                        <span className="muted block text-[12px]">{e.sourceRef}</span>
                      </td>
                      <td>{t(`sourceTypes.${e.sourceType}`)}</td>
                      <td className="whitespace-nowrap">
                        {by ? pickLocalized(by, locale) : e.recordedById}
                      </td>
                      <td className="font-bold whitespace-nowrap tabular-nums">
                        {e.kind === 'income' ? '+' : '−'} {taka(e.amount)}
                      </td>
                      <td className="whitespace-nowrap">
                        {e.verificationStatus === 'pending' ? (
                          <span className="flex items-center gap-2">
                            <StatusChip label={t('content.pendingApproval')} tone="warn" />
                            {role === 'super_admin' ? (
                              <LedgerApproveButton entryId={e.id} label={t('content.approveEntry')} />
                            ) : null}
                          </span>
                        ) : (
                          <StatusChip label={t('status.verified')} tone="ok" />
                        )}
                        {e.voucherUrl ? (
                          <a href={e.voucherUrl} target="_blank" rel="noreferrer" className="muted block text-[11.5px] underline">
                            {t('content.voucher')}
                          </a>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        </TableFilter>
      </SectionCard>
    </section>
  );
}
