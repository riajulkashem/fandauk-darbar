import Link from 'next/link';
import { DonateSection } from '@/components/template/sections/donate';
import { donationRepository } from '@/features/donations/repository';
import type { DonationPurposeId } from '@/features/donations/types';
import { API_ENABLED, apiJson } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

interface Campaign {
  type: string;
  code: string;
  name: Record<Locale, string>;
  goal: string | null;
  raised: string;
  percent: number;
  deadline: string | null;
  donate_url: string;
}

interface PublicTotals {
  publishTotals: boolean;
  funds: Array<{
    fund: string;
    income: string;
    expense: string;
    balance: string;
  }>;
}

export default async function DonatePage({
  params,
  searchParams,
}: PageProps<'/[locale]/donate'>) {
  const locale = (await params).locale as Locale;
  const { purpose, amount, project, trip } = await searchParams;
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

  let campaigns: Campaign[] = [];
  let totals: PublicTotals | null = null;
  if (API_ENABLED) {
    try {
      const data = await apiJson<{ campaigns: Campaign[] }>(
        '/api/v1/donations/campaigns/',
      );
      campaigns = data.campaigns ?? [];
    } catch {
      campaigns = [];
    }
    try {
      totals = await apiJson<PublicTotals>('/api/v1/content/public-totals/');
    } catch {
      totals = null;
    }
  }

  return (
    <>
      <DonateSection
        locale={locale}
        standalone
        initialPurpose={initialPurpose}
        initialAmount={initialAmount}
        initialProjectCode={typeof project === 'string' ? project : undefined}
        initialTripCode={typeof trip === 'string' ? trip : undefined}
      />
      {campaigns.length ? (
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <h2 className="font-display text-xl font-bold">
            {locale === 'bn' ? 'চলমান ক্যাম্পেইন' : 'Ongoing campaigns'}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {campaigns.map((c) => {
              const pct = Math.min(100, Math.max(0, c.percent || 0));
              return (
                <article key={`${c.type}-${c.code}`} className="glass rounded-3xl p-5">
                  <h3 className="font-bold leading-snug">
                    {pickLocalized(c.name, locale)}
                  </h3>
                  <div
                    className="mt-3 h-2.5 overflow-hidden rounded-full bg-black/10"
                    role="progressbar"
                    aria-valuenow={Math.round(pct)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="h-full rounded-full bg-[var(--primary)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-2 text-[13px] text-text/65">
                    {formatMoney(locale, Number(c.raised) || 0)}
                    {c.goal
                      ? ` / ${formatMoney(locale, Number(c.goal) || 0)} (${Math.round(pct)}%)`
                      : ''}
                  </p>
                  <Link
                    href={withLocale(locale, c.donate_url)}
                    className="btn-gold mt-3 inline-flex !px-4 !py-2 text-[12.5px]"
                  >
                    {locale === 'bn' ? 'এই ক্যাম্পেইনে দান করুন' : 'Donate to this campaign'}
                  </Link>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}
      {totals?.publishTotals && totals.funds.length ? (
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <h2 className="font-display text-xl font-bold">
            {locale === 'bn' ? 'প্রকাশিত হিসাব সারাংশ' : 'Published accounts summary'}
          </h2>
          <div className="glass mt-4 overflow-x-auto rounded-3xl p-5">
            <table className="w-full text-left text-[13.5px]">
              <thead>
                <tr className="text-text/55">
                  <th className="pb-2 pr-4 font-semibold">
                    {locale === 'bn' ? 'তহবিল' : 'Fund'}
                  </th>
                  <th className="pb-2 pr-4 font-semibold">
                    {locale === 'bn' ? 'আয়' : 'Income'}
                  </th>
                  <th className="pb-2 pr-4 font-semibold">
                    {locale === 'bn' ? 'ব্যয়' : 'Expense'}
                  </th>
                  <th className="pb-2 font-semibold">
                    {locale === 'bn' ? 'ব্যালান্স' : 'Balance'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {totals.funds.map((f) => (
                  <tr key={f.fund} className="border-t border-[var(--glass-border)]">
                    <td className="py-2 pr-4 font-medium">{f.fund}</td>
                    <td className="py-2 pr-4">{formatMoney(locale, Number(f.income) || 0)}</td>
                    <td className="py-2 pr-4">{formatMoney(locale, Number(f.expense) || 0)}</td>
                    <td className="py-2">{formatMoney(locale, Number(f.balance) || 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </>
  );
}
