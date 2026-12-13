import { getTranslations } from 'next-intl/server';
import {
  AdminPageHeader,
  RestrictedPanel,
  SectionCard,
  TableWrap,
} from '@/features/admin/components/admin-ui';
import { adminRepository, moduleBlocked } from '@/features/admin/repository';
import { getCurrentAdminRole } from '@/features/admin/session';
import type { Locale } from '@/i18n/routing';
import { pickLocalized } from '@/lib/utils';

export default async function AdminActivitiesPage({
  params,
}: PageProps<'/[locale]/admin/activities'>) {
  const locale = (await params).locale as Locale;
  const role = await getCurrentAdminRole();
  const t = await getTranslations({ locale, namespace: 'admin' });

  if (moduleBlocked(role, 'activities')) {
    return (
      <section>
        <AdminPageHeader title={t('activities.title')} summary={t('activities.summary')} />
        <RestrictedPanel locale={locale} />
      </section>
    );
  }

  const actT = await getTranslations({ locale, namespace: 'activitiesPage.tabs' });
  const activities = await adminRepository.activities();

  return (
    <section>
      <AdminPageHeader title={t('activities.title')} summary={t('activities.summary')} />
      <SectionCard title={t('activities.title')}>
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th>{t('activities.colTitle')}</th>
                <th>{t('activities.colCategory')}</th>
                <th>{t('activities.colDate')}</th>
                <th>{t('activities.colVenue')}</th>
                <th>{t('activities.colRecurrence')}</th>
              </tr>
            </thead>
            <tbody>
              {activities.map((a) => (
                <tr key={a.id} data-status={a.category}>
                  <td className="font-semibold">{pickLocalized(a.title, locale)}</td>
                  <td>{actT(a.category)}</td>
                  <td>{pickLocalized(a.dateLabel, locale)}</td>
                  <td>{pickLocalized(a.venue, locale)}</td>
                  <td>
                    {a.recurrenceLabel ? pickLocalized(a.recurrenceLabel, locale) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      </SectionCard>
    </section>
  );
}
