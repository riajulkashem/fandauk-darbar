import { getTranslations } from 'next-intl/server';
import { PaginationControls } from '@/features/admin/components/pagination-controls';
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
import { formatDate } from '@/lib/format';
import { pickLocalized } from '@/lib/utils';

export default async function AdminInboxPage({
  params,
  searchParams,
}: PageProps<'/[locale]/admin/inbox'>) {
  const locale = (await params).locale as Locale;
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? '1') || 1);
  const role = await getCurrentAdminRole();
  const t = await getTranslations({ locale, namespace: 'admin' });

  if (moduleBlocked(role, 'inbox')) {
    return (
      <section>
        <AdminPageHeader title={t('inbox.title')} summary={t('inbox.summary')} />
        <RestrictedPanel locale={locale} />
      </section>
    );
  }

  const { items, count, pageSize } = await adminRepository.inboxPaged(role, page);
  const statusLabel = (s: string) =>
    s === 'pending'
      ? t('status.pendingVerification')
      : s === 'approved'
        ? t('status.approved')
        : s === 'rejected'
          ? t('status.rejected')
          : s === 'new'
            ? t('status.new')
            : t('status.read');
  const statusTone = (s: string) =>
    s === 'approved' || s === 'read'
      ? ('ok' as const)
      : s === 'rejected'
        ? ('err' as const)
        : ('warn' as const);

  return (
    <section>
      <AdminPageHeader title={t('inbox.title')} summary={t('inbox.summary')} />
      <SectionCard title={t('inbox.title')}>
        <TableFilter
          statusOptions={[
            { value: 'membership', label: t('inbox.kinds.membership') },
            { value: 'safar', label: t('inbox.kinds.safar') },
            { value: 'contact', label: t('inbox.kinds.contact') },
          ]}
        >
          <TableWrap>
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t('inbox.colItem')}</th>
                  <th>{t('inbox.colRequester')}</th>
                  <th>{t('inbox.colMobile')}</th>
                  <th>{t('inbox.colDate')}</th>
                  <th>{t('inbox.colStatus')}</th>
                  <th aria-label={t('actions.approve')} />
                </tr>
              </thead>
              <tbody>
                {items.map((i) => (
                  <tr key={i.id} data-status={i.kind}>
                    <td>
                      <span className="chip cat-gold mr-2">{t(`inbox.kinds.${i.kind}`)}</span>
                      <span className="font-semibold">{pickLocalized(i.title, locale)}</span>
                      <span className="muted block text-[12px]">{pickLocalized(i.summary, locale)}</span>
                    </td>
                    <td>{pickLocalized(i.requester, locale)}</td>
                    <td className="whitespace-nowrap tabular-nums">{i.mobile ?? '—'}</td>
                    <td className="whitespace-nowrap">
                      {formatDate(locale, new Date(`${i.dateISO}T00:00:00+06:00`))}
                    </td>
                    <td>
                      <StatusChip label={statusLabel(i.status)} tone={statusTone(i.status)} />
                    </td>
                    <td>
                      {i.status === 'pending' || i.status === 'new' ? (
                        <ReviewActions
                          kind="approved"
                          primaryLabelKey="approve"
                          endpoint={
                            i.refId && i.rawKind === 'application'
                              ? `/members/applications/${i.refId}/approve/`
                              : i.refId && i.rawKind === 'registration'
                                ? `/safar/registrations/${i.refId}/approve/`
                                : i.refId
                                  ? `/content/contact-messages/${i.refId}/mark-read/`
                                  : undefined
                          }
                          rejectEndpoint={
                            i.refId && i.rawKind === 'application'
                              ? `/members/applications/${i.refId}/reject/`
                              : i.refId && i.rawKind === 'registration'
                                ? `/safar/registrations/${i.refId}/reject/`
                                : i.refId
                                  ? `/content/contact-messages/${i.refId}/mark-read/`
                                  : undefined
                          }
                        />
                      ) : (
                        <span className="muted text-[12px]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </TableFilter>
        <PaginationControls
          page={page}
          totalCount={count}
          pageSize={pageSize}
          basePath="/admin/inbox"
          locale={locale}
        />
      </SectionCard>
    </section>
  );
}
