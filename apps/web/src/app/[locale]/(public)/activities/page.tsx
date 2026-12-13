import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { SectionHeading } from '@/components/ui/section-heading';
import { ActivityTabs } from '@/features/activities/components/activity-tabs';
import { SafarRegistrationForm } from '@/features/activities/components/safar-registration-form';
import { activitiesRepository } from '@/features/activities/repository';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

/** Activities & safar (final plan §5.8): category tabs + registration form. */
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

      <ActivityTabs activities={activities} safars={safars} locale={locale} />

      <section id="safar-register" className="mt-14 max-w-3xl scroll-mt-24">
        <SectionHeading title={page('registerTitle')} className="mb-6" />
        <SafarRegistrationForm
          trips={safars
            .filter((s) => s.status === 'upcoming')
            .map((safar) => ({
              id: safar.id,
              label: `${pickLocalized(safar.destination, locale)} — ${pickLocalized(safar.dateLabel, locale)}`,
            }))}
        />
      </section>
    </div>
  );
}
