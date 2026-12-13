import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { SectionHeading } from '@/components/ui/section-heading';
import { Chip } from '@/components/ui/chip';
import { PatternDivider } from '@/components/ui/pattern-divider';
import { activitiesRepository } from '@/features/activities/repository';
import { SafarRegistrationForm } from '@/features/activities/components/safar-registration-form';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

export default async function ActivitiesPage({
  params,
}: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const page = await getTranslations({
    locale,
    namespace: 'activitiesPage',
  });
  const [activities, safars] = await Promise.all([
    activitiesRepository.upcoming(),
    activitiesRepository.safars(),
  ]);

  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader
        title={nav('activities')}
        summary={page('summary')}
        breadcrumbs={[
          { label: nav('home'), href: withLocale(locale, '/') },
          { label: nav('activities') },
        ]}
      />

      <section>
        <SectionHeading title={page('upcomingTitle')} className="mb-4" />
        {activities.length > 0 ? (
          <ul className="divide-y divide-sand/70">
            {activities.map((activity) => (
              <li key={activity.id} className="py-5">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="font-display text-xl font-semibold text-primary">
                    {pickLocalized(activity.title, locale)}
                  </h3>
                  {activity.recurrenceLabel ? (
                    <Chip>{pickLocalized(activity.recurrenceLabel, locale)}</Chip>
                  ) : null}
                </div>
                <p className="mt-1 text-text/70">
                  {pickLocalized(activity.dateLabel, locale)}
                  <span aria-hidden="true"> · </span>
                  {pickLocalized(activity.venue, locale)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-text/65">{page('noActivities')}</p>
        )}
      </section>

      <PatternDivider className="my-14" />

      <section>
        <SectionHeading title={page('safarTitle')} className="mb-6" />
        <ul className="grid gap-4 sm:grid-cols-2">
          {safars.map((safar) => (
            <li
              key={safar.id}
              className="rounded-3xl border border-sand bg-white/70 p-6"
            >
              <h3 className="font-display text-2xl font-semibold text-primary">
                {pickLocalized(safar.destination, locale)}
              </h3>
              <p className="mt-1 font-medium text-accent-ink">
                {pickLocalized(safar.dateLabel, locale)}
              </p>
              <p className="mt-3 text-text/70">
                {pickLocalized(safar.note, locale)}
              </p>
              <a
                href="#safar-register"
                className="mt-4 inline-flex min-h-11 items-center font-medium text-primary underline decoration-sand underline-offset-4 hover:decoration-accent"
              >
                {page('registerTitle')}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section id="safar-register" className="mt-14 max-w-3xl scroll-mt-24">
        <SectionHeading title={page('registerTitle')} className="mb-6" />
        <SafarRegistrationForm
          trips={safars.map((safar) => ({
            id: safar.id,
            label: `${pickLocalized(safar.destination, locale)} — ${pickLocalized(safar.dateLabel, locale)}`,
          }))}
        />
      </section>
    </div>
  );
}
