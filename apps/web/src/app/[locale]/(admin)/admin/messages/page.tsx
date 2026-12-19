import { getTranslations } from 'next-intl/server';
import { CampaignComposer } from '@/features/admin/components/admin-forms';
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
import { API_ENABLED } from '@/lib/api';

export default async function AdminMessagesPage({
  params,
}: PageProps<'/[locale]/admin/messages'>) {
  const locale = (await params).locale as Locale;
  const role = await getCurrentAdminRole();
  const t = await getTranslations({ locale, namespace: 'admin' });

  if (moduleBlocked(role, 'messages')) {
    return (
      <section>
        <AdminPageHeader title={t('messages.title')} />
        <RestrictedPanel locale={locale} />
      </section>
    );
  }

  const contacts = await adminRepository.contactRows(role);
  const campaigns = await adminRepository.campaigns(role);

  return (
    <section>
      <AdminPageHeader title={t('messages.title')} />

      <SectionCard title={t('messages.contactsTitle')}>
        <TableFilter>
          <TableWrap>
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t('messages.colContact')}</th>
                  <th>{t('messages.colPhone')}</th>
                  <th>{t('messages.colChannels')}</th>
                  <th>{t('messages.colConsent')}</th>
                </tr>
              </thead>
              <tbody>
                {contacts.map((c) => {
                  return (
                    <tr key={c.personId} data-status={c.channels.join(' ')}>
                      <td className="font-semibold">
                        {pickLocalized(c.person.name, locale)}
                      </td>
                      <td className="tabular-nums">{c.person.mobile}</td>
                      <td>
                        <span className="flex flex-wrap gap-1.5">
                          {c.channels.map((ch) => (
                            <span key={ch} className="chip cat-gold">
                              {t(`messages.channel.${ch}`)}
                            </span>
                          ))}
                        </span>
                      </td>
                      <td>
                        <StatusChip
                          label={t(c.optedIn ? 'status.consentYes' : 'status.consentNo')}
                          tone={c.optedIn ? 'ok' : 'err'}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        </TableFilter>
      </SectionCard>

      <SectionCard title={t('messages.campaignsTitle')}>
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th>{t('messages.colCampaign')}</th>
                <th>{t('messages.colChannel')}</th>
                <th>{t('messages.colRecipients')}</th>
                <th>{t('messages.colDelivered')}</th>
                <th>{t('messages.colDate')}</th>
                <th>{t('messages.colStatus')}</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => (
                <tr key={c.id} data-status={c.status}>
                  <td className="font-semibold">{pickLocalized(c.title, locale)}</td>
                  <td>{t(`messages.channel.${c.channel}`)}</td>
                  <td className="tabular-nums">{formatMoney(locale, c.recipients)}</td>
                  <td className="tabular-nums">
                    {c.delivered != null ? formatMoney(locale, c.delivered) : '—'}
                  </td>
                  <td className="whitespace-nowrap">
                    {c.sentAtISO
                      ? formatDate(locale, new Date(`${c.sentAtISO}T00:00:00+06:00`))
                      : '—'}
                  </td>
                  <td>
                    <StatusChip
                      label={t(c.status === 'sent' ? 'status.sent' : 'status.draft')}
                      tone={c.status === 'sent' ? 'ok' : 'warn'}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      </SectionCard>

      <SectionCard title={t('messages.composeTitle')}>
        {!API_ENABLED ? (
          <p className="muted mb-4 text-sm leading-6">{t('messages.composeNote')}</p>
        ) : null}
        <CampaignComposer
          consentedCount={contacts.filter((c) => c.optedIn).length}
        />
      </SectionCard>
    </section>
  );
}
