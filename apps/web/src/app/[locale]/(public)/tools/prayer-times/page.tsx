import { ToolsSection } from '@/components/template/sections/tools';
import { prayerRepository } from '@/features/islamic-tools/repository';
import { API_ENABLED } from '@/lib/api';
import type { Locale } from '@/i18n/routing';

export default async function PrayerTimesPage({
  params,
}: PageProps<'/[locale]/tools/prayer-times'>) {
  const locale = (await params).locale as Locale;
  const [districts, settings, dhikrs, duas] = await Promise.all([
    prayerRepository.districts(),
    prayerRepository.settings(),
    API_ENABLED ? prayerRepository.dhikrs() : undefined,
    API_ENABLED ? prayerRepository.duas() : undefined,
  ]);
  return (
    <ToolsSection
      locale={locale}
      standalone
      initialTool="prayer"
      districts={districts}
      settings={settings}
      dhikrs={dhikrs}
      duas={duas}
    />
  );
}
