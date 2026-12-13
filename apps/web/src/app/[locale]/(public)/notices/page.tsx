import { NoticesSection } from '@/components/template/sections/notices';
import type { Locale } from '@/i18n/routing';

export default async function NoticesPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  return <NoticesSection locale={locale} standalone />;
}
