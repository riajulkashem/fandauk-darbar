import { ToolsSection } from '@/components/template/sections/tools';
import { prayerRepository } from '@/features/islamic-tools/repository';
import type { Locale } from '@/i18n/routing';

export default async function ZakatPage({
  params,
}: PageProps<'/[locale]/tools/zakat'>) {
  const locale = (await params).locale as Locale;
  const [districts, settings] = await Promise.all([
    prayerRepository.districts(),
    prayerRepository.settings(),
  ]);
  return (
    <ToolsSection
      locale={locale}
      standalone
      initialTool="zakat"
      districts={districts}
      settings={settings}
    />
  );
}
