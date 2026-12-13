import { MahfilSection } from '@/components/template/sections/mahfil';
import type { Locale } from '@/i18n/routing';

export default async function MahfilPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  return <MahfilSection locale={locale} standalone />;
}
