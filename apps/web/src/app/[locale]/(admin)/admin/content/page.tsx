import { getTranslations } from 'next-intl/server';
import {
  AdminPageHeader,
  RestrictedPanel,
  SectionCard,
  StatusChip,
  TableWrap,
} from '@/features/admin/components/admin-ui';
import { VerifyTag } from '@/components/ui/verify-tag';
import {
  GalleryUploadForm,
  NoticeCreateForm,
  PageCreateForm,
} from '@/features/admin/components/admin-forms';
import { adminRepository, moduleBlocked } from '@/features/admin/repository';
import { getCurrentAdminRole } from '@/features/admin/session';
import type { Locale } from '@/i18n/routing';
import { formatMoney } from '@/lib/format';
import { pickLocalized } from '@/lib/utils';

export default async function AdminContentPage({
  params,
}: PageProps<'/[locale]/admin/content'>) {
  const locale = (await params).locale as Locale;
  const role = await getCurrentAdminRole();
  const t = await getTranslations({ locale, namespace: 'admin' });

  if (moduleBlocked(role, 'content')) {
    return (
      <section>
        <AdminPageHeader title={t('content.title')} summary={t('content.summary')} />
        <RestrictedPanel locale={locale} />
      </section>
    );
  }

  const noticeT = await getTranslations({ locale, namespace: 'noticesPage' });
  const galleryT = await getTranslations({ locale, namespace: 'galleryPage' });
  const pages = await adminRepository.contentPages(role);
  const notices = await adminRepository.notices(role);
  const albums = await adminRepository.albums(role);
  const contact = await adminRepository.contactInfo(role);

  return (
    <section>
      <AdminPageHeader title={t('content.title')} summary={t('content.summary')} />

      <SectionCard title={t('content.noticesTitle')}>
        <NoticeCreateForm />
      </SectionCard>

      <SectionCard title={t('content.pagesTitle')}>
        <div className="mb-4">
          <PageCreateForm />
        </div>
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th>{t('content.colTitle')}</th>
                <th>{t('content.colSlug')}</th>
                <th>{t('content.colStatus')}</th>
              </tr>
            </thead>
            <tbody>
              {pages.map((p) => (
                <tr key={p.id} data-status={p.status}>
                  <td className="font-semibold">
                    {pickLocalized(p.title, locale)}
                    {p.verify ? <VerifyTag locale={locale} /> : null}
                  </td>
                  <td className="muted tabular-nums">{p.slug}</td>
                  <td>
                    <StatusChip
                      label={t(p.status === 'published' ? 'status.published' : 'status.draft')}
                      tone={p.status === 'published' ? 'ok' : 'warn'}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      </SectionCard>

      <SectionCard title={t('content.noticesTitle')}>
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th>{t('content.colTitle')}</th>
                <th>{t('content.colCategory')}</th>
                <th>{t('content.colDate')}</th>
                <th>{t('content.colStatus')}</th>
              </tr>
            </thead>
            <tbody>
              {notices.map((n) => (
                <tr key={n.id} data-status="">
                  <td className="font-semibold">
                    {pickLocalized(n.title, locale)}
                    {n.pinned ? (
                      <span className="chip cat-gold ml-2">{t('content.pinned')}</span>
                    ) : null}
                  </td>
                  <td>{noticeT(`categories.${n.category}`)}</td>
                  <td className="whitespace-nowrap">{pickLocalized(n.dateLabel, locale)}</td>
                  <td>
                    <StatusChip label={t('status.published')} tone="ok" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      </SectionCard>

      <SectionCard title={t('content.galleryTitle')}>
        <p className="muted mb-4 text-[13px] leading-6">{t('content.consentNote')}</p>
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th>{t('content.colTitle')}</th>
                <th>{t('content.colCategory')}</th>
                <th>{galleryT('year')}</th>
                <th>{t('content.colMedia')}</th>
                <th>{t('content.colConsent')}</th>
              </tr>
            </thead>
            <tbody>
              {albums.map((a) => {
                const consentCount = a.media.filter((m) => m.guardianConsent).length;
                return (
                  <tr key={a.id} data-status={a.category}>
                    <td className="font-semibold">{pickLocalized(a.title, locale)}</td>
                    <td>{galleryT(`categories.${a.category}`)}</td>
                    <td className="tabular-nums">{formatMoney(locale, Number(a.year) || 0)}</td>
                    <td className="tabular-nums">{formatMoney(locale, a.media.length)}</td>
                    <td>
                      <StatusChip
                        label={
                          consentCount > 0
                            ? `${t('status.consentYes')} (${formatMoney(locale, consentCount)})`
                            : '—'
                        }
                        tone={consentCount > 0 ? 'ok' : 'neutral'}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableWrap>
        <div className="mt-5 border-t border-[var(--adm-line)] pt-4">
          <GalleryUploadForm
            albums={albums.map((a) => ({
              albumId: a.id,
              label: pickLocalized(a.title, locale),
            }))}
          />
        </div>
      </SectionCard>

      {contact ? (
        <SectionCard title={t('content.contactTitle')}>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="muted text-[12px] font-bold">{t('settings.branch')}</dt>
              <dd className="mt-1">{pickLocalized(contact.address, locale)}</dd>
            </div>
            <div>
              <dt className="muted text-[12px] font-bold">
                {locale === 'bn' ? 'ফোন' : 'Phone'}
                {contact.phonesNeedVerification ? <VerifyTag locale={locale} /> : null}
              </dt>
              <dd className="mt-1">{contact.phones.join(' · ')}</dd>
            </div>
            <div>
              <dt className="muted text-[12px] font-bold">
                {locale === 'bn' ? 'ইমেইল' : 'Email'}
              </dt>
              <dd className="mt-1">{pickLocalized(contact.email, locale)}</dd>
            </div>
            <div>
              <dt className="muted text-[12px] font-bold">
                {t('settings.officeNote')}
                {contact.officeHoursNeedVerification ? <VerifyTag locale={locale} /> : null}
              </dt>
              <dd className="mt-1">{pickLocalized(contact.officeHours, locale)}</dd>
            </div>
          </dl>
        </SectionCard>
      ) : null}
    </section>
  );
}
