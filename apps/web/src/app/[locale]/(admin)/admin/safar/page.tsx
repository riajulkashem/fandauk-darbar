import { getTranslations } from 'next-intl/server';
import {
  AdminPageHeader,
  RestrictedPanel,
  SectionCard,
  StatusChip,
  TableWrap,
} from '@/features/admin/components/admin-ui';
import { VerifyTag } from '@/components/ui/verify-tag';
import { ParticipantCreateForm, SafarItineraryForm } from '@/features/admin/components/admin-forms';
import { adminRepository, moduleBlocked } from '@/features/admin/repository';
import { getCurrentAdminRole } from '@/features/admin/session';
import { canViewFinance } from '@/features/admin/access';
import type { Locale } from '@/i18n/routing';
import { formatMoney } from '@/lib/format';
import { pickLocalized } from '@/lib/utils';

export default async function AdminSafarPage({
  params,
}: PageProps<'/[locale]/admin/safar'>) {
  const locale = (await params).locale as Locale;
  const role = await getCurrentAdminRole();
  const t = await getTranslations({ locale, namespace: 'admin' });

  if (moduleBlocked(role, 'safar')) {
    return (
      <section>
        <AdminPageHeader title={t('safar.title')} />
        <RestrictedPanel locale={locale} />
      </section>
    );
  }

  const trips = await adminRepository.safars(role);
  const hidePayments = !canViewFinance(role);
  const persons = await adminRepository.persons(role);
  const personName = (id: string) =>
    persons.find((p) => p.id === id)?.name ?? null;
  const taka = (n: number) => `৳ ${formatMoney(locale, n)}`;
  const payTone = { paid: 'ok', partial: 'warn', unpaid: 'err' } as const;
  const payLabel = {
    paid: t('status.paid'),
    partial: t('status.partial'),
    unpaid: t('status.unpaid'),
  };

  return (
    <section>
      <AdminPageHeader title={t('safar.title')} />
      {canViewFinance(role) ? (
        <SectionCard title={t('safar.participantsTitle')}>
          <ParticipantCreateForm
            trips={trips.map(({ trip }) => ({
              slug: trip.slug,
              label: pickLocalized(trip.destination, locale),
            }))}
            persons={persons.map((p) => ({
              code: p.id,
              label: pickLocalized(p.name, locale),
            }))}
          />
        </SectionCard>
      ) : null}
      {hidePayments ? (
        <p className="muted mb-6 text-sm">{t('safar.paymentsHiddenNote')}</p>
      ) : null}

      {trips.map(({ trip, admin, participants }) => (
        <div key={trip.id} className="mb-6">
          <SectionCard title={`${pickLocalized(trip.destination, locale)} — ${pickLocalized(trip.dateLabel, locale)}`}>
            {trip.verify ? <VerifyTag locale={locale} /> : null}
            <div className="mb-5 grid grid-cols-3 gap-3 text-center">
              <div className="glass rounded-xl p-3">
                <p className="text-lg font-bold tabular-nums">
                  {formatMoney(locale, admin?.registeredCount ?? 0)}
                </p>
                <p className="muted text-[12px] font-semibold">{t('safar.colRegistered')}</p>
              </div>
              <div className="glass rounded-xl p-3">
                <p className="text-lg font-bold tabular-nums">
                  {formatMoney(locale, admin?.expectedCount ?? 0)}
                </p>
                <p className="muted text-[12px] font-semibold">{t('safar.colExpected')}</p>
              </div>
              {!hidePayments ? (
                <div className="glass rounded-xl p-3">
                  <p className="text-lg font-bold tabular-nums">{taka(admin?.collected ?? 0)}</p>
                  <p className="muted text-[12px] font-semibold">{t('safar.colCollected')}</p>
                </div>
              ) : (
                <div className="glass rounded-xl p-3">
                  <p className="text-lg font-bold">{pickLocalized(trip.routeLabel, locale)}</p>
                </div>
              )}
            </div>

            {participants.length > 0 ? (
              <>
                <h3 className="mb-3 text-sm font-bold">{t('safar.participantsTitle')}</h3>
                <TableWrap>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>{t('safar.colParticipant')}</th>
                        {!hidePayments ? <th>{t('safar.colDue')}</th> : null}
                        {!hidePayments ? <th>{t('safar.colPaid')}</th> : null}
                        {!hidePayments ? <th>{t('safar.colStatus')}</th> : null}
                      </tr>
                    </thead>
                    <tbody>
                      {participants.map((p) => {
                        const person = personName(p.personId);
                        return (
                          <tr key={p.personId} data-status={p.status}>
                            <td className="font-semibold">
                              {person ? pickLocalized(person, locale) : p.personId}
                            </td>
                            {!hidePayments ? (
                              <td className="tabular-nums">{taka(p.due)}</td>
                            ) : null}
                            {!hidePayments ? (
                              <td className="tabular-nums">{taka(p.paid)}</td>
                            ) : null}
                            {!hidePayments ? (
                              <td>
                                <StatusChip label={payLabel[p.status]} tone={payTone[p.status]} />
                              </td>
                            ) : null}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </TableWrap>
              </>
            ) : null}

            {admin && admin.expenses.length > 0 && !hidePayments ? (
              <div className="mt-5">
                <h3 className="mb-3 text-sm font-bold">{t('safar.expensesTitle')}</h3>
                <TableWrap>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>{t('safar.colExpense')}</th>
                        <th>{t('safar.colAmount')}</th>
                        <th>{t('safar.colPosted')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {admin.expenses.map((x) => (
                        <tr key={pickLocalized(x.label, locale)} data-status="">
                          <td>{pickLocalized(x.label, locale)}</td>
                          <td className="tabular-nums">{taka(x.amount)}</td>
                          <td>
                            <StatusChip
                              label={t(x.posted ? 'status.posted' : 'status.notPosted')}
                              tone={x.posted ? 'ok' : 'neutral'}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
                {trip.status === 'upcoming' ? (
                  <p className="muted mt-3 text-[12px]">{t('safar.budgetNote')}</p>
                ) : null}
              </div>
            ) : null}

            <SafarItineraryForm slug={trip.slug} initial={trip.itinerary} />
          </SectionCard>
        </div>
      ))}
    </section>
  );
}
