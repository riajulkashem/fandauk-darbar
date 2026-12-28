import { ToolsSection } from '@/components/template/sections/tools';
import { contentRepository } from '@/features/content/repository';
import { prayerRepository } from '@/features/islamic-tools/repository';
import { API_ENABLED } from '@/lib/api';
import type { Locale } from '@/i18n/routing';

export default async function HijriPage({
  params,
}: PageProps<'/[locale]/tools/hijri'>) {
  const locale = (await params).locale as Locale;
  const [districts, settings, dhikrs, duas, sectionHeadings] = await Promise.all([
    prayerRepository.districts(),
    prayerRepository.settings(),
    API_ENABLED ? prayerRepository.dhikrs() : undefined,
    API_ENABLED ? prayerRepository.duas() : undefined,
    contentRepository.sectionHeadings(),
  ]);
  return (
    <ToolsSection
      locale={locale}
      standalone
      heading={sectionHeadings.tools.heading}
      initialTool="hijri"
      districts={districts}
      settings={settings}
      dhikrs={dhikrs}
      duas={duas}
    />
  );
}
