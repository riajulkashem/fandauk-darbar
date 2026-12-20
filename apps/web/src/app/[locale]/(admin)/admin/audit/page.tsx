import { getTranslations } from 'next-intl/server';
import { PaginationControls } from '@/features/admin/components/pagination-controls';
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
import { formatDate, formatTime } from '@/lib/format';
import { pickLocalized } from '@/lib/utils';

export default async function AdminAuditPage({
  params,
  searchParams,
}: PageProps<'/[locale]/admin/audit'>) {
  const locale = (await params).locale as Locale;
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? '1') || 1);
  const role = await getCurrentAdminRole();
  const t = await getTranslations({ locale, namespace: 'admin' });

  if (moduleBlocked(role, 'audit')) {
    return (
      <section>
        <AdminPageHeader title={t('audit.title')} summary={t('audit.summary')} />
        <RestrictedPanel locale={locale} />
      </section>
    );
  }

  const { items: entries, count, pageSize } = await adminRepository.auditPaged(role, page);
  const tone = {
    finance: 'ok',
    content: 'gold',
    user: 'warn',
    mahfil: 'neutral',
    settings: 'neutral',
  } as const;

  return (
    <section>
      <AdminPageHeader title={t('audit.title')} summary={t('audit.summary')} />
      <SectionCard title={t('audit.title')}>
        <TableFilter
          statusOptions={[
            { value: 'finance', label: t('audit.kinds.finance') },
            { value: 'content', label: t('audit.kinds.content') },
            { value: 'user', label: t('audit.kinds.user') },
            { value: 'mahfil', label: t('audit.kinds.mahfil') },
            { value: 'settings', label: t('audit.kinds.settings') },
          ]}
        >
          <TableWrap>
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t('audit.colTime')}</th>
                  <th>{t('audit.colActor')}</th>
                  <th>{t('audit.colAction')}</th>
                  <th>{t('audit.colTarget')}</th>
                  <th>{t('audit.colKind')}</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((a) => {
                  const actor = a.actorName ?? adminRepository.staffName(a.actorId);
                  const at = new Date(a.atISO);
                  return (
                    <tr key={a.id} data-status={a.kind}>
                      <td className="whitespace-nowrap">
                        {formatDate(locale, at)}
                        <span className="muted block text-[12px] tabular-nums">
                          {formatTime(locale, at)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap">
                        {actor ? pickLocalized(actor, locale) : a.actorId}
                      </td>
                      <td>{pickLocalized(a.action, locale)}</td>
                      <td className="muted">{pickLocalized(a.target, locale)}</td>
                      <td>
                        <StatusChip label={t(`audit.kinds.${a.kind}`)} tone={tone[a.kind]} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        </TableFilter>
        <PaginationControls
          page={page}
          totalCount={count}
          pageSize={pageSize}
          basePath="/admin/audit"
          locale={locale}
        />
      </SectionCard>
    </section>
  );
}
