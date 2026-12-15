import { ActivitiesSection } from '@/components/template/sections/activities';
import { API_ENABLED } from '@/lib/api';
import { activitiesToTpl } from '@/lib/template-adapters';
import { activitiesRepository } from '@/features/activities/repository';
import type { Locale } from '@/i18n/routing';

export default async function ActivitiesPage({
  params,
}: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const activities = API_ENABLED
    ? activitiesToTpl(
        await activitiesRepository.upcoming(),
        await activitiesRepository.safars(),
      )
    : undefined;
  return <ActivitiesSection locale={locale} standalone activities={activities} />;
}
