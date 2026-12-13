import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { DonationForm } from '@/features/donations/components/donation-form';
import { donationRepository } from '@/features/donations/repository';
import type { DonationPurposeId } from '@/features/donations/types';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';

/** Donate (final plan §5.6/D3): single-page flow, calm, no animation. */
export default async function DonatePage({
  params,
  searchParams,
}: PageProps<'/[locale]/donate'>) {
  const locale = (await params).locale as Locale;
  const { purpose } = await searchParams;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const page = await getTranslations({ locale, namespace: 'donatePage' });

  const [purposeIds, bankDetails] = await Promise.all([
    donationRepository.purposes(),
    donationRepository.bankDetails(),
  ]);
  const initialPurpose =
    typeof purpose === 'string' &&
    purposeIds.includes(purpose as DonationPurposeId)
      ? (purpose as DonationPurposeId)
      : undefined;

  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader
        title={page('title')}
        summary={page('summary')}
        breadcrumbs={[
          { label: nav('home'), href: withLocale(locale, '/') },
          { label: nav('donate') },
        ]}
      />
      <div className="max-w-3xl">
        <DonationForm
          purposeIds={purposeIds}
          initialPurpose={initialPurpose}
          bankDetails={bankDetails}
        />
      </div>
    </div>
  );
}
