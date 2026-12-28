import { ActivitiesSection } from '@/components/template/sections/activities';
import { API_ENABLED } from '@/lib/api';
import { activitiesToTpl } from '@/lib/template-adapters';
import { contentRepository } from '@/features/content/repository';
import { activitiesRepository } from '@/features/activities/repository';
import type { Locale } from '@/i18n/routing';

export default async function ActivitiesPage({
  params,
}: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const [activities, sectionHeadings] = await Promise.all([
    API_ENABLED
      ? Promise.all([
          activitiesRepository.upcoming(),
          activitiesRepository.safars(),
        ]).then(([acts, safars]) => activitiesToTpl(acts, safars))
      : Promise.resolve(undefined),
    contentRepository.sectionHeadings(),
  ]);
  return (
    <ActivitiesSection
      locale={locale}
      standalone
      activities={activities}
      heading={sectionHeadings.activities.heading}
    />
  );
}
