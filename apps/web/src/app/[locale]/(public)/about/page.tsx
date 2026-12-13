import { AboutSection } from '@/components/template/sections/about';
import type { Locale } from '@/i18n/routing';

export default async function AboutPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  return <AboutSection locale={locale} standalone />;
}
