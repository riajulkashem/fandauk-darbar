import { getTranslations } from 'next-intl/server';
import { DonateSectionCopyForm } from '@/features/admin/components/admin-forms';
import { ReviewActions } from '@/features/admin/components/review-actions';
import { TableFilter } from '@/features/admin/components/table-filter';
import {
  AdminPageHeader,
  RestrictedPanel,
  SectionCard,
  StatusChip,
  TableWrap,
} from '@/features/admin/components/admin-ui';
import { adminRepository, moduleBlocked } from '@/features/admin/repository';
import { getCurrentAdminRole } from '@/features/admin/session';
import type { Locale } from '@/i18n/routing';
import { formatDate, formatMoney } from '@/lib/format';
import { pickLocalized } from '@/lib/utils';

const STATUS_TONE = {
  verified: 'ok',
  pending: 'warn',
  failed: 'err',
} as const;

export default async function AdminDonationsPage({
  params,
}: PageProps<'/[locale]/admin/donations'>) {
  const locale = (await params).locale as Locale;
  const role = await getCurrentAdminRole();
  const t = await getTranslations({ locale, namespace: 'admin' });

  if (moduleBlocked(role, 'donations')) {
    return (
      <section>
        <AdminPageHeader title={t('donations.title')} summary={t('donations.summary')} />
        <RestrictedPanel locale={locale} />
      </section>
    );
  }

  const purposes = await getTranslations({ locale, namespace: 'donations.purposes' });
  const [donations, donateSection] = await Promise.all([
    adminRepository.donations(role),
    adminRepository.donateSection(role),
  ]);
  const isDonorView = role === 'donor_member';
  const statusLabel = (s: string) =>
    s === 'verified'
      ? t('status.verified')
      : s === 'pending'
        ? t('status.pendingVerification')
        : t('status.failed');

  return (
    <section>
      <AdminPageHeader
        title={t('donations.title')}
        summary={isDonorView ? t('dashboard.donorNote') : t('donations.summary')}
      />
      <p className="muted mb-6 text-sm leading-6">{t('donations.note')}</p>

      {donateSection ? <DonateSectionCopyForm initial={donateSection} /> : null}

      <SectionCard title={t('donations.title')}>
        <TableFilter
          statusOptions={[
            { value: 'verified', label: t('status.verified') },
            { value: 'pending', label: t('status.pendingVerification') },
            { value: 'failed', label: t('status.failed') },
          ]}
        >
          <TableWrap>
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t('donations.colDate')}</th>
                  <th>{t('donations.colDonor')}</th>
                  <th>{t('donations.colPurpose')}</th>
                  <th>{t('donations.colChannel')}</th>
                  <th>{t('donations.colTxn')}</th>
                  <th>{t('donations.colAmount')}</th>
                  <th>{t('donations.colStatus')}</th>
                  {!isDonorView ? <th>{t('donations.colPosted')}</th> : null}
                  {!isDonorView ? <th aria-label={t('actions.verifyPost')} /> : null}
                </tr>
              </thead>
              <tbody>
                {donations.map((d) => (
                  <tr key={d.id} data-status={d.status}>
                    <td className="whitespace-nowrap">
                      {formatDate(locale, new Date(`${d.dateISO}T00:00:00+06:00`))}
                    </td>
                    <td>
                      {d.anonymous || !d.donorName ? (
                        <span className="muted italic">{t('status.anonymous')}</span>
                      ) : (
                        pickLocalized(d.donorName, locale)
                      )}
                      {d.receiptNo ? (
                        <span className="muted block text-[12px]">{d.receiptNo}</span>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap">{purposes(d.purpose)}</td>
                    <td>{pickLocalized(d.channel, locale)}</td>
                    <td className="muted whitespace-nowrap text-[12px]">{d.transactionRef}</td>
                    <td className="font-bold whitespace-nowrap tabular-nums">
                      ৳ {formatMoney(locale, d.amount)}
                    </td>
                    <td>
                      <StatusChip label={statusLabel(d.status)} tone={STATUS_TONE[d.status]} />
                    </td>
                    {!isDonorView ? (
                      <td>
                        <StatusChip
                          label={t(d.postedToLedger ? 'status.posted' : 'status.notPosted')}
                          tone={d.postedToLedger ? 'ok' : 'neutral'}
                        />
                      </td>
                    ) : null}
                    {!isDonorView ? (
                      <td>
                        {d.status === 'pending' ? (
                          <ReviewActions
                            kind="verified"
                            primaryLabelKey="verifyPost"
                            endpoint={`/donations/donations/${d.id}/verify/`}
                            rejectEndpoint={`/donations/donations/${d.id}/reject/`}
                          />
                        ) : (
                          <span className="muted text-[12px]">—</span>
                        )}
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </TableFilter>
      </SectionCard>
    </section>
  );
}
