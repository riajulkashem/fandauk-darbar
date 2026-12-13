import { InstitutionsSection } from '@/components/template/sections/institutions';
import type { Locale } from '@/i18n/routing';

export default async function InstitutionsPage({
  params,
}: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  return <InstitutionsSection locale={locale} standalone />;
}
