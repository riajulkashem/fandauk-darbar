import { AboutSection } from '@/components/template/sections/about';
import { API_ENABLED } from '@/lib/api';
import { leadershipToPirs } from '@/lib/template-adapters';
import { contentRepository } from '@/features/content/repository';
import type { Locale } from '@/i18n/routing';

export default async function AboutPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const lineage = await contentRepository.lineage();
  const pirs = API_ENABLED
    ? leadershipToPirs({ leadership: await contentRepository.leadership() })
    : undefined;
  return <AboutSection locale={locale} standalone lineage={lineage} pirs={pirs} />;
}
