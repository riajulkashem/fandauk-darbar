import { DonateSection } from '@/components/template/sections/donate';
import { donationRepository } from '@/features/donations/repository';
import type { DonationPurposeId } from '@/features/donations/types';
import type { Locale } from '@/i18n/routing';

export default async function DonatePage({
  params,
  searchParams,
}: PageProps<'/[locale]/donate'>) {
  const locale = (await params).locale as Locale;
  const { purpose, amount } = await searchParams;
  const purposeIds = await donationRepository.purposes();
  const initialPurpose =
    typeof purpose === 'string' &&
    purposeIds.includes(purpose as DonationPurposeId)
      ? (purpose as DonationPurposeId)
      : undefined;
  const initialAmount =
    typeof amount === 'string' && Number(amount) > 0
      ? Number(amount)
      : undefined;

  return (
    <DonateSection
      locale={locale}
      standalone
      initialPurpose={initialPurpose}
      initialAmount={initialAmount}
    />
  );
}
