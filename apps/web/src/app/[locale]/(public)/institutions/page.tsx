import { InstitutionsSection } from '@/components/template/sections/institutions';
import { API_ENABLED } from '@/lib/api';
import { institutionsToTpl } from '@/lib/template-adapters';
import { institutionRepository } from '@/features/institutions/repository';
import type { Locale } from '@/i18n/routing';

export default async function InstitutionsPage({
  params,
}: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const institutions = API_ENABLED
    ? institutionsToTpl(await institutionRepository.list())
    : undefined;
  return <InstitutionsSection locale={locale} standalone institutions={institutions} />;
}
