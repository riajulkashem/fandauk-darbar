import { getTranslations } from 'next-intl/server';
import { ReviewActions } from '@/features/admin/components/review-actions';
import {
  AdminPageHeader,
  RestrictedPanel,
  SectionCard,
  StatusChip,
  TableWrap,
} from '@/features/admin/components/admin-ui';
import { VerifyTag } from '@/components/ui/verify-tag';
import { MahfilCreateForm, MahfilSectionCopyForm } from '@/features/admin/components/admin-forms';
import { adminRepository, moduleBlocked } from '@/features/admin/repository';
import { getCurrentAdminRole } from '@/features/admin/session';
import type { Locale } from '@/i18n/routing';
import { formatDate } from '@/lib/format';
import { pickLocalized } from '@/lib/utils';

const SLOT_TONE = {
  open: 'ok',
  requested: 'warn',
  booked: 'gold',
  completed: 'neutral',
} as const;

export default async function AdminMahfilPage({
  params,
}: PageProps<'/[locale]/admin/mahfil'>) {
  const locale = (await params).locale as Locale;
  const role = await getCurrentAdminRole();
  const t = await getTranslations({ locale, namespace: 'admin' });

  if (moduleBlocked(role, 'mahfil')) {
    return (
      <section>
        <AdminPageHeader title={t('mahfilAdmin.title')} />
        <RestrictedPanel locale={locale} />
      </section>
    );
  }

  const mahfilT = await getTranslations({ locale, namespace: 'mahfilPage' });
  const [mahfils, bookings, mahfilSection] = await Promise.all([
    adminRepository.mahfils(),
    adminRepository.bookings(role),
    adminRepository.mahfilSection(role),
  ]);
  const dISO = (iso: string) => formatDate(locale, new Date(`${iso}T00:00:00+06:00`));

  return (
    <section>
      <AdminPageHeader
        title={t('mahfilAdmin.title')}
       
        actions={<MahfilCreateForm />}
      />

      {mahfilSection ? <MahfilSectionCopyForm initial={mahfilSection} /> : null}

      <SectionCard title={t('mahfilAdmin.scheduleTitle')}>
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th>{t('mahfilAdmin.colDate')}</th>
                <th>{t('mahfilAdmin.colTitle')}</th>
                <th>{t('mahfilAdmin.colVenue')}</th>
                <th>{mahfilT('typeLabel')}</th>
                <th>{t('mahfilAdmin.colSlot')}</th>
              </tr>
            </thead>
            <tbody>
              {mahfils.map((m) => (
                <tr key={m.id} data-status={m.status}>
                  <td className="whitespace-nowrap font-semibold">
                    {dISO(m.dateISO)}
                    <span className="muted block text-[12px] font-normal">{m.timeLabel}</span>
                  </td>
                  <td>
                    {pickLocalized(m.title, locale)}
                    {m.verify ? <VerifyTag locale={locale} /> : null}
                  </td>
                  <td>{pickLocalized(m.venue, locale)}</td>
                  <td>{mahfilT(`types.${m.type}`)}</td>
                  <td>
                    <StatusChip label={mahfilT(`status.${m.status}`)} tone={SLOT_TONE[m.status]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      </SectionCard>

      <SectionCard title={t('mahfilAdmin.bookingsTitle')}>
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th>{t('mahfilAdmin.colDate')}</th>
                <th>{t('mahfilAdmin.colTitle')}</th>
                <th>{t('mahfilAdmin.colRequester')}</th>
                <th>{t('mahfilAdmin.colMobile')}</th>
                <th>{t('mahfilAdmin.colEvent')}</th>
                <th>{t('mahfilAdmin.colAttendees')}</th>
                <th>{t('mahfilAdmin.colStatus')}</th>
                <th aria-label={t('actions.confirm')} />
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id} data-status={b.status}>
                  <td className="whitespace-nowrap font-semibold">{dISO(b.dateISO)}</td>
                  <td>{pickLocalized(b.title, locale)}</td>
                  <td>
                    {pickLocalized(b.requester, locale)}
                    <span className="muted block text-[12px]">
                      {pickLocalized(b.village, locale)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap tabular-nums">{b.mobile}</td>
                  <td>{pickLocalized(b.eventType, locale)}</td>
                  <td className="tabular-nums">{b.expectedAttendees}</td>
                  <td>
                    <StatusChip
                      label={t(
                        b.status === 'pending'
                          ? 'status.pendingVerification'
                          : b.status === 'confirmed'
                            ? 'status.confirmed'
                            : 'status.rejected',
                      )}
                      tone={b.status === 'pending' ? 'warn' : b.status === 'confirmed' ? 'ok' : 'err'}
                    />
                  </td>
                  <td>
                    {b.status === 'pending' ? (
                      <ReviewActions
                        kind="confirmed"
                        primaryLabelKey="confirm"
                        endpoint={`/mahfil/bookings/${b.id}/confirm/`}
                        rejectEndpoint={`/mahfil/bookings/${b.id}/reject/`}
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
      </SectionCard>
    </section>
  );
}
