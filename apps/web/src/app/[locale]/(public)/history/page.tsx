import { HistorySection } from '@/components/template/sections/history';
import { API_ENABLED } from '@/lib/api';
import { historyToTimeline } from '@/lib/template-adapters';
import { contentRepository } from '@/features/content/repository';
import type { Locale } from '@/i18n/routing';

export default async function HistoryPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const [section, entries] = await Promise.all([
    contentRepository.historySection(),
    API_ENABLED
      ? contentRepository.history().then(historyToTimeline)
      : Promise.resolve(undefined),
  ]);
  return <HistorySection locale={locale} standalone section={section} entries={entries} />;
}
