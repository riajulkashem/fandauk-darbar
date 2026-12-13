import { getTranslations } from 'next-intl/server';
import { ToolShell } from '@/components/islamic-tools/tool-shell';
import { PrayerTimesTool } from '@/features/islamic-tools/components/prayer-times-tool';
import { todayDhakaISO } from '@/features/islamic-tools/prayer';
import { prayerRepository } from '@/features/islamic-tools/repository';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';

/** Prayer times (final plan §6): adhan Karachi/Hanafi, district select, 30-day table. */
export default async function PrayerTimesPage({
  params,
}: PageProps<'/[locale]/tools/prayer-times'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const tools = await getTranslations({ locale, namespace: 'tools' });
  const [districts, settings] = await Promise.all([
    prayerRepository.districts(),
    prayerRepository.settings(),
  ]);

  return (
    <ToolShell
      title={tools('prayerTimes')}
      summary={tools('prayerTimesDesc')}
      breadcrumbs={[
        { label: nav('home'), href: withLocale(locale, '/') },
        { label: nav('islamicTools'), href: withLocale(locale, '/tools') },
        { label: tools('prayerTimes') },
      ]}
    >
      <PrayerTimesTool
        districts={districts}
        settings={settings}
        locale={locale}
        todayISO={todayDhakaISO()}
      />
    </ToolShell>
  );
}
