import { ActivitiesSection } from '@/components/template/sections/activities';
import type { Locale } from '@/i18n/routing';

export default async function ActivitiesPage({
  params,
}: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  return <ActivitiesSection locale={locale} standalone />;
}
