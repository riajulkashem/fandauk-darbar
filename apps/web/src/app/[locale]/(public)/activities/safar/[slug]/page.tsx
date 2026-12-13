import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { SectionHeading } from '@/components/ui/section-heading';
import { VerifyTag } from '@/components/ui/verify-tag';
import { SafarRegistrationForm } from '@/features/activities/components/safar-registration-form';
import { activitiesRepository } from '@/features/activities/repository';
import { routing, type Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

/** Safar detail (final plan §5.8): route/cost/seats + registration. */
export async function generateStaticParams() {
  const safars = await activitiesRepository.safars();
  return routing.locales.flatMap((locale) =>
    safars.map((safar) => ({ locale, slug: safar.slug })),
  );
}

export default async function SafarDetailPage({
  params,
}: PageProps<'/[locale]/activities/safar/[slug]'>) {
  const { slug } = await params;
  const locale = (await params).locale as Locale;
  const safar = await activitiesRepository.safarBySlug(slug);
  if (!safar) notFound();

  const nav = await getTranslations({ locale, namespace: 'nav' });
  const page = await getTranslations({
    locale,
    namespace: 'activitiesPage',
  });

  const infoRows = [
    { label: page('routeLabel'), value: pickLocalized(safar.routeLabel, locale) },
    { label: page('costLabel'), value: pickLocalized(safar.costLabel, locale) },
    { label: page('seatsLabel'), value: pickLocalized(safar.seatsLabel, locale) },
  ];

  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader
        title={pickLocalized(safar.destination, locale)}
        summary={pickLocalized(safar.dateLabel, locale)}
        breadcrumbs={[
          { label: nav('home'), href: withLocale(locale, '/') },
          { label: nav('activities'), href: withLocale(locale, '/activities') },
          { label: pickLocalized(safar.destination, locale) },
        ]}
      />

      <div className="max-w-3xl">
        <dl className="divide-y divide-sand/70 rounded-[20px] border border-sand bg-surface px-6 py-2">
          {infoRows.map((row) => (
            <div key={row.label} className="flex flex-wrap items-baseline gap-x-6 gap-y-1 py-4">
              <dt className="min-w-24 font-medium text-text/60">{row.label}</dt>
              <dd className="font-medium">
                {row.value}
                {safar.verify ? <VerifyTag locale={locale} /> : null}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-text/75">{pickLocalized(safar.note, locale)}</p>

        {safar.status === 'upcoming' ? (
          <section id="safar-register" className="mt-12 scroll-mt-24">
            <SectionHeading title={page('registerTitle')} className="mb-6" />
            <SafarRegistrationForm
              trips={[
                {
                  id: safar.id,
                  label: `${pickLocalized(safar.destination, locale)} — ${pickLocalized(safar.dateLabel, locale)}`,
                },
              ]}
              initialTrip={safar.id}
            />
          </section>
        ) : null}
      </div>
    </div>
  );
}
