import { AboutSection } from '@/components/template/sections/about';
import { API_ENABLED } from '@/lib/api';
import { leadershipToPirs } from '@/lib/template-adapters';
import { contentRepository } from '@/features/content/repository';
import type { Locale } from '@/i18n/routing';

export default async function AboutPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const pirs = API_ENABLED
    ? leadershipToPirs(await contentRepository.about())
    : undefined;
  return <AboutSection locale={locale} standalone pirs={pirs} />;
}
