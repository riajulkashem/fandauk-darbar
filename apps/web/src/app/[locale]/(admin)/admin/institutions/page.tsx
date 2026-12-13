import { getTranslations } from 'next-intl/server';
import {
  AdminPageHeader,
  RestrictedPanel,
  SectionCard,
  TableWrap,
} from '@/features/admin/components/admin-ui';
import { VerifyTag } from '@/components/ui/verify-tag';
import { adminRepository, moduleBlocked } from '@/features/admin/repository';
import { getCurrentAdminRole } from '@/features/admin/session';
import type { Locale } from '@/i18n/routing';
import { formatMoney } from '@/lib/format';
import { pickLocalized } from '@/lib/utils';

export default async function AdminInstitutionsPage({
  params,
}: PageProps<'/[locale]/admin/institutions'>) {
  const locale = (await params).locale as Locale;
  const role = await getCurrentAdminRole();
  const t = await getTranslations({ locale, namespace: 'admin' });

  if (moduleBlocked(role, 'institutions')) {
    return (
      <section>
        <AdminPageHeader title={t('institutions.title')} summary={t('institutions.summary')} />
        <RestrictedPanel locale={locale} />
      </section>
    );
  }

  const rows = await adminRepository.institutions(role);
  const taka = (n: number) => `৳ ${formatMoney(locale, n)}`;
  const hasFinance = rows.some((r) => r.finance);

  return (
    <section>
      <AdminPageHeader title={t('institutions.title')} summary={t('institutions.summary')} />
      {!hasFinance ? (
        <p className="muted mb-6 text-sm leading-6">{t('institutions.noFinanceNote')}</p>
      ) : null}

      {rows.map(({ institution, finance }) => (
        <SectionCard
          key={institution.slug}
          title={pickLocalized(institution.name, locale)}
        >
          <p className="muted mb-2 text-sm leading-6">
            {pickLocalized(institution.summary, locale)}
          </p>
          <p className="mb-4 text-sm">
            {pickLocalized(institution.historyLine, locale)}
            {institution.classesVerify ? <VerifyTag locale={locale} /> : null}
          </p>
          {institution.classesList.length > 0 ? (
            <p className="mb-4 flex flex-wrap gap-1.5">
              {institution.classesList.map((c) => (
                <span key={pickLocalized(c, locale)} className="chip">
                  {pickLocalized(c, locale)}
                </span>
              ))}
              {finance?.studentsLabel ? (
                <span className="chip cat-gold">
                  {pickLocalized(finance.studentsLabel, locale)}
                </span>
              ) : null}
            </p>
          ) : null}

          {finance ? (
            <>
              <h3 className="mb-3 text-sm font-bold">{t('institutions.financeTitle')}</h3>
              <TableWrap>
                <table className="tbl">
                  <thead>
                    <tr>
                      <th />
                      <th>{t('status.income')}</th>
                      <th>{t('status.expense')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr data-status="">
                      <td className="font-semibold">{locale === 'bn' ? 'এই মাস' : 'This month'}</td>
                      <td className="tabular-nums">{taka(finance.incomeMonth)}</td>
                      <td className="tabular-nums">{taka(finance.expenseMonth)}</td>
                    </tr>
                    <tr data-status="">
                      <td className="font-semibold">{locale === 'bn' ? 'এই বছর' : 'This year'}</td>
                      <td className="tabular-nums">{taka(finance.incomeYear)}</td>
                      <td className="tabular-nums">{taka(finance.expenseYear)}</td>
                    </tr>
                  </tbody>
                </table>
              </TableWrap>
              <p className="muted mt-3 text-[12px] leading-5">{t('institutions.postedNote')}</p>
            </>
          ) : null}
        </SectionCard>
      ))}
    </section>
  );
}
