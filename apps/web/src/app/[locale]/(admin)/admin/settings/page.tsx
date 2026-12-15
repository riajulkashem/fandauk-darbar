import { getTranslations } from 'next-intl/server';
import {
  AdminPageHeader,
  RestrictedPanel,
  SectionCard,
  StatusChip,
} from '@/features/admin/components/admin-ui';
import { VerifyTag } from '@/components/ui/verify-tag';
import { adminRepository, moduleBlocked } from '@/features/admin/repository';
import { getCurrentAdminRole } from '@/features/admin/session';
import type { Locale } from '@/i18n/routing';
import { formatDate, formatMoney } from '@/lib/format';
import { pickLocalized } from '@/lib/utils';

export default async function AdminSettingsPage({
  params,
}: PageProps<'/[locale]/admin/settings'>) {
  const locale = (await params).locale as Locale;
  const role = await getCurrentAdminRole();
  const t = await getTranslations({ locale, namespace: 'admin' });

  if (moduleBlocked(role, 'settings')) {
    return (
      <section>
        <AdminPageHeader title={t('settings.title')} summary={t('settings.summary')} />
        <RestrictedPanel locale={locale} />
      </section>
    );
  }

  const [prayer, bank] = await Promise.all([
    adminRepository.prayerSettings(role),
    adminRepository.bankDetails(role),
  ]);
  const settings = await adminRepository.settings(role);
  const taka = (n: number) => `৳ ${formatMoney(locale, n)}`;

  return (
    <section>
      <AdminPageHeader title={t('settings.title')} summary={t('settings.summary')} />

      {prayer ? (
        <SectionCard title={t('settings.prayerTitle')}>
          <dl className="grid gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="muted text-[12px] font-bold">{t('settings.methodLabel')}</dt>
              <dd className="mt-1 font-semibold">
                {pickLocalized(prayer.methodLabel, locale)}
              </dd>
            </div>
            <div>
              <dt className="muted text-[12px] font-bold">{t('settings.hijriOffsetLabel')}</dt>
              <dd className="mt-1 font-semibold tabular-nums">
                {formatMoney(locale, prayer.hijriOffsetDays)}
              </dd>
            </div>
            <div>
              <dt className="muted text-[12px] font-bold">{t('settings.publishTotals')}</dt>
              <dd className="mt-2">
                <StatusChip
                  label={t(settings?.publishTotals ? 'status.published' : 'status.draft')}
                  tone={settings?.publishTotals ? 'ok' : 'neutral'}
                />
                <span className="muted block text-[12px] leading-5">
                  {t('settings.publishTotalsNote')}
                </span>
              </dd>
            </div>
          </dl>

          <h3 className="mt-6 mb-3 text-sm font-bold">
            {t('settings.nisabTitle')}
            {prayer.nisab.verify ? <VerifyTag locale={locale} /> : null}
          </h3>
          <dl className="grid gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="muted text-[12px] font-bold">{t('settings.goldPerGram')}</dt>
              <dd className="mt-1 font-semibold tabular-nums">{taka(prayer.nisab.goldPerGram)}</dd>
            </div>
            <div>
              <dt className="muted text-[12px] font-bold">{t('settings.silverPerGram')}</dt>
              <dd className="mt-1 font-semibold tabular-nums">{taka(prayer.nisab.silverPerGram)}</dd>
            </div>
            <div>
              <dt className="muted text-[12px] font-bold">{t('settings.updatedOn')}</dt>
              <dd className="mt-1 font-semibold">
                {formatDate(locale, new Date(`${prayer.nisab.updatedOnISO}T00:00:00+06:00`))}
              </dd>
            </div>
          </dl>
        </SectionCard>
      ) : null}

      {bank ? (
        <SectionCard title={t('settings.bankTitle')}>
          {bank.verify ? <VerifyTag locale={locale} /> : null}
          <dl className="mt-3 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="muted text-[12px] font-bold">{t('settings.bankName')}</dt>
              <dd className="mt-1">{pickLocalized(bank.bankName, locale)}</dd>
            </div>
            <div>
              <dt className="muted text-[12px] font-bold">{t('settings.accountName')}</dt>
              <dd className="mt-1">{pickLocalized(bank.accountName, locale)}</dd>
            </div>
            <div>
              <dt className="muted text-[12px] font-bold">{t('settings.accountNo')}</dt>
              <dd className="mt-1 tabular-nums">{bank.accountNo}</dd>
            </div>
            <div>
              <dt className="muted text-[12px] font-bold">{t('settings.branch')}</dt>
              <dd className="mt-1">{pickLocalized(bank.branch, locale)}</dd>
            </div>
          </dl>
        </SectionCard>
      ) : null}

      <SectionCard title={t('settings.contactTitle')}>
        <p className="text-sm">
          <span className="muted font-bold">{t('settings.officeNote')}: </span>
          {settings ? pickLocalized(settings.officeNote, locale) : '—'}
          <VerifyTag locale={locale} />
        </p>
      </SectionCard>
    </section>
  );
}
