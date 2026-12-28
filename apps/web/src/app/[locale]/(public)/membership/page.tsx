import { MembershipSection } from '@/components/template/sections/membership';
import { contentRepository } from '@/features/content/repository';
import type { Locale } from '@/i18n/routing';

export default async function MembershipPage({
  params,
}: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const section = await contentRepository.membershipSection();
  return <MembershipSection locale={locale} standalone section={section} />;
}
