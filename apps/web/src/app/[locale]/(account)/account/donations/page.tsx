import { AccountDashboard, type AccountRecord } from '@/features/donor-area/components/account-dashboard';
import { donorRepository } from '@/features/donor-area/repository';
import { PURPOSE_TO_FUND } from '@/features/donations/fund-map';
import type { Locale } from '@/i18n/routing';
import { pickLocalized } from '@/lib/utils';

export default async function AccountDonationsPage({
  params,
}: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const [me, donations, memberships] = await Promise.all([
    donorRepository.me(),
    donorRepository.donations(),
    donorRepository.memberships(),
  ]);

  const records: AccountRecord[] = donations.map((d) => ({
    id: d.receiptNo,
    receiptNo: d.receiptNo,
    dateISO: d.dateISO,
    fund: PURPOSE_TO_FUND[d.purpose],
    method: d.method ?? '—',
    amount: d.amount,
    donor: d.donor ?? pickLocalized(me.name, locale),
    status: 'Verified',
  }));

  return (
    <AccountDashboard
      locale={locale}
      tab="donations"
      donorName={pickLocalized(me.name, locale)}
      email="abdullah.murid@example.com"
      membershipActive={memberships.length > 0}
      records={records}
    />
  );
}
