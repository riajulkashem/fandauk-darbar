import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { AccountDonations } from '@/features/donor-area/components/account-donations';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';

/** Donation history (final plan §5.14): cards on phones, table above. */
export default async function AccountDonationsPage({
  params,
}: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: 'donorPage' });
  const nav = await getTranslations({ locale, namespace: 'nav' });

  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader
        title={t('donationsTitle')}
        breadcrumbs={[
          { label: nav('home'), href: withLocale(locale, '/') },
          { label: t('dashboard'), href: withLocale(locale, '/account') },
          { label: t('donationsTitle') },
        ]}
      />
      <Suspense fallback={null}>
        <AccountDonations locale={locale} />
      </Suspense>
    </div>
  );
}
