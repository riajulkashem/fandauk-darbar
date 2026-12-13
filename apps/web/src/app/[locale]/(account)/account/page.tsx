import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { SectionHeading } from '@/components/ui/section-heading';
import { donorRepository } from '@/features/donor-area/repository';
import { membersRepository } from '@/features/members/repository';
import type { Locale } from '@/i18n/routing';
import { formatDate, formatMoney, formatNumber } from '@/lib/format';
import { pickLocalized, withLocale } from '@/lib/utils';

/** Donor dashboard (final plan §5.14): totals, recent gifts, memberships. */
export default async function AccountPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: 'donorPage' });
  const purposes = await getTranslations({
    locale,
    namespace: 'donations.purposes',
  });
  const membershipLabels = await getTranslations({
    locale,
    namespace: 'membershipPage.types',
  });
  const nav = await getTranslations({ locale, namespace: 'nav' });

  const [me, donations, memberships, projects] = await Promise.all([
    donorRepository.me(),
    donorRepository.donations(),
    donorRepository.memberships(),
    membersRepository.complexProjects(),
  ]);
  const total = donations.reduce((sum, d) => sum + d.amount, 0);
  const recent = donations.slice(0, 3);
  const projectName = (id?: string) =>
    projects.find((p) => p.id === id);

  const stats = [
    { label: t('totalGiven'), value: `৳${formatMoney(locale, total)}` },
    { label: t('donationCount'), value: formatNumber(locale, donations.length) },
    { label: t('membershipsTitle'), value: formatNumber(locale, memberships.length) },
  ];

  return (
    <div className="shell py-10 sm:py-14">
      <p className="rounded-[20px] border border-accent/40 bg-marigold-soft px-4 py-3 font-medium text-accent-ink">
        {t('sampleBanner')}
      </p>

      <h1 className="mt-8 font-display text-3xl font-bold text-primary sm:text-4xl">
        {t('welcome')}, {pickLocalized(me.name, locale)}
      </h1>

      <dl className="mt-8 grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-[20px] border border-sand bg-surface p-5"
          >
            <dt className="text-text/60">{stat.label}</dt>
            <dd className="mt-1 font-display text-3xl font-bold tabular-nums text-primary">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      <section className="mt-12 max-w-4xl">
        <SectionHeading
          title={t('recentTitle')}
          href={withLocale(locale, '/account/donations')}
          hrefLabel={t('viewAll')}
          className="mb-2"
        />
        {recent.length > 0 ? (
          <ul className="divide-y divide-sand/70">
            {recent.map((record) => (
              <li key={record.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                <span>
                  <span className="font-medium text-primary">
                    {purposes(record.purpose)}
                  </span>{' '}
                  <span className="tabular-nums text-text/60">
                    · {formatDate(locale, new Date(`${record.dateISO}T12:00:00+06:00`))}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-semibold tabular-nums">
                    ৳{formatMoney(locale, record.amount)}
                  </span>
                  <Link
                    href={withLocale(locale, `/account/receipts/${record.id}`)}
                    className="font-medium text-primary underline decoration-sand underline-offset-4 hover:decoration-accent"
                  >
                    {record.receiptNo}
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-text/65">{t('emptyText')}</p>
        )}
      </section>

      <section className="mt-12 max-w-4xl">
        <SectionHeading title={t('membershipsTitle')} className="mb-4" />
        <ul className="space-y-3">
          {memberships.map((membership) => {
            const project = projectName(membership.projectId);
            return (
              <li
                key={membership.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-sand bg-surface px-5 py-4"
              >
                <div>
                  <p className="font-display text-lg font-semibold text-primary">
                    {membershipLabels(membership.type)}
                    {project
                      ? ` · ${pickLocalized(project.name, locale)}`
                      : ''}
                  </p>
                  <p className="text-sm text-text/60">
                    {pickLocalized(membership.sinceLabel, locale)}
                  </p>
                </div>
                <Chip tone="success">{t('activeStatus')}</Chip>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="mt-12">
        <Button href={withLocale(locale, '/donate')} variant="accent" size="lg">
          {nav('donate')}
        </Button>
      </div>
    </div>
  );
}
