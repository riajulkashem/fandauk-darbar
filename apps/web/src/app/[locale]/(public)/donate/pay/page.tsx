import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { MockGateway } from '@/features/donations/components/mock-gateway';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';

/** Mock gateway (development only, final plan §5.6). Real flow is backend-side. */
export default async function DonatePayPage({
  params,
}: PageProps<'/[locale]/donate/pay'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const page = await getTranslations({ locale, namespace: 'payPage' });

  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader
        title={page('title')}
        summary={page('devNote')}
        breadcrumbs={[
          { label: nav('home'), href: withLocale(locale, '/') },
          { label: nav('donate'), href: withLocale(locale, '/donate') },
          { label: page('title') },
        ]}
      />
      <Suspense fallback={null}>
        <MockGateway />
      </Suspense>
    </div>
  );
}
