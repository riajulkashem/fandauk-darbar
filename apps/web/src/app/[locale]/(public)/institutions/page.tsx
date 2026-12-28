import { InstitutionsSection } from '@/components/template/sections/institutions';
import { API_ENABLED } from '@/lib/api';
import { institutionsToTpl } from '@/lib/template-adapters';
import { contentRepository } from '@/features/content/repository';
import { institutionRepository } from '@/features/institutions/repository';
import type { Locale } from '@/i18n/routing';

export default async function InstitutionsPage({
  params,
}: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const [institutions, sectionHeadings] = await Promise.all([
    API_ENABLED ? institutionRepository.list().then(institutionsToTpl) : Promise.resolve(undefined),
    contentRepository.sectionHeadings(),
  ]);
  return (
    <InstitutionsSection
      locale={locale}
      standalone
      institutions={institutions}
      heading={sectionHeadings.institutions.heading}
      stripStats={sectionHeadings.institutions.stripStats}
    />
  );
}
