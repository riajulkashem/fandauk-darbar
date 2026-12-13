import { getTranslations } from 'next-intl/server';
import { ToolShell } from '@/components/islamic-tools/tool-shell';
import { QiblaFinder } from '@/features/islamic-tools/components/qibla-finder';
import { prayerRepository } from '@/features/islamic-tools/repository';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';

/** Qibla finder (final plan §6): compass with static-bearing/map fallback. */
export default async function QiblaPage({
  params,
}: PageProps<'/[locale]/tools/qibla'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const tools = await getTranslations({ locale, namespace: 'tools' });
  const districts = await prayerRepository.districts();

  return (
    <ToolShell
      title={tools('qibla')}
      summary={tools('qiblaDesc')}
      breadcrumbs={[
        { label: nav('home'), href: withLocale(locale, '/') },
        { label: nav('islamicTools'), href: withLocale(locale, '/tools') },
        { label: tools('qibla') },
      ]}
    >
      <QiblaFinder districts={districts} locale={locale} />
    </ToolShell>
  );
}
