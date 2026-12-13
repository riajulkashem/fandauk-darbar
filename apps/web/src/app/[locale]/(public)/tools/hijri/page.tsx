import { getTranslations } from 'next-intl/server';
import { ToolShell } from '@/components/islamic-tools/tool-shell';
import { HijriCalendar } from '@/features/islamic-tools/components/hijri-calendar';
import { todayDhakaISO } from '@/features/islamic-tools/prayer';
import { prayerRepository } from '@/features/islamic-tools/repository';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';

/** Hijri calendar (final plan §6): Umm al-Qura + local moon-sighting offset. */
export default async function HijriPage({
  params,
}: PageProps<'/[locale]/tools/hijri'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const tools = await getTranslations({ locale, namespace: 'tools' });
  const settings = await prayerRepository.settings();

  return (
    <ToolShell
      title={tools('hijri')}
      summary={tools('hijriDesc')}
      breadcrumbs={[
        { label: nav('home'), href: withLocale(locale, '/') },
        { label: nav('islamicTools'), href: withLocale(locale, '/tools') },
        { label: tools('hijri') },
      ]}
    >
      <HijriCalendar
        locale={locale}
        offsetDays={settings.hijriOffsetDays}
        todayISO={todayDhakaISO()}
      />
    </ToolShell>
  );
}
