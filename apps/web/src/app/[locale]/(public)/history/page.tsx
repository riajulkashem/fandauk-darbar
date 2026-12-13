import { HistorySection } from '@/components/template/sections/history';
import type { Locale } from '@/i18n/routing';

export default async function HistoryPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  return <HistorySection locale={locale} standalone />;
}
