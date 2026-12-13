import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { PaymentResult } from '@/features/donations/components/payment-result';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';

/**
 * Payment result (final plan §5.6): status comes from
 * repository.verifyPayment(orderId) — never from URL parameters.
 */
export default async function DonateResultPage({
  params,
}: PageProps<'/[locale]/donate/result'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const page = await getTranslations({ locale, namespace: 'resultPage' });

  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader
        title={page('title')}
        breadcrumbs={[
          { label: nav('home'), href: withLocale(locale, '/') },
          { label: nav('donate'), href: withLocale(locale, '/donate') },
          { label: page('title') },
        ]}
      />
      <Suspense fallback={null}>
        <PaymentResult />
      </Suspense>
    </div>
  );
}
