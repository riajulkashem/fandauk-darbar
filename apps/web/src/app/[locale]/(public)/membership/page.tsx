import { MembershipSection } from '@/components/template/sections/membership';
import type { Locale } from '@/i18n/routing';

export default async function MembershipPage({
  params,
}: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  return <MembershipSection locale={locale} standalone />;
}
