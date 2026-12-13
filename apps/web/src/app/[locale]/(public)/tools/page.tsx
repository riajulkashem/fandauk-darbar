import { getTranslations } from 'next-intl/server';
import { PrayerStrip } from '@/components/islamic-tools/prayer-strip';
import { ToolLinkCard } from '@/components/islamic-tools/tool-link-card';
import { PageHeader } from '@/components/ui/page-header';
import { prayerRepository } from '@/features/islamic-tools/repository';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';

const TOOL_LINKS = [
  { key: 'prayerTimes', path: '/tools/prayer-times' },
  { key: 'hijri', path: '/tools/hijri' },
  { key: 'qibla', path: '/tools/qibla' },
  { key: 'zakat', path: '/tools/zakat' },
  { key: 'tasbih', path: '/tools/tasbih' },
  { key: 'duas', path: '/tools/duas' },
] as const;

/** Islamic tools hub (final plan §5.13): PrayerStrip + six tinted tiles. */
export default async function ToolsPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const tools = await getTranslations({ locale, namespace: 'tools' });
  const today = await prayerRepository.today();

  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader
        title={tools('title')}
        summary={tools('summary')}
        breadcrumbs={[
          { label: nav('home'), href: withLocale(locale, '/') },
          { label: nav('islamicTools') },
        ]}
      />

      <PrayerStrip data={today} locale={locale} />

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TOOL_LINKS.map(({ key, path }, i) => (
          <li key={key}>
            <ToolLinkCard
              title={tools(key)}
              description={tools(`${key}Desc`)}
              href={withLocale(locale, path)}
              tint={i % 2 === 0 ? 'mint' : 'marigold'}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
