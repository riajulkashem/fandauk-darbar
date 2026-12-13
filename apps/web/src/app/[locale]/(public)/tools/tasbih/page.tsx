import { getTranslations } from 'next-intl/server';
import { ToolShell } from '@/components/islamic-tools/tool-shell';
import { TasbihCounter } from '@/features/islamic-tools/components/tasbih-counter';
import { prayerRepository } from '@/features/islamic-tools/repository';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';

/** Digital tasbih (final plan §6): haptic counter persisted on-device. */
export default async function TasbihPage({
  params,
}: PageProps<'/[locale]/tools/tasbih'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const tools = await getTranslations({ locale, namespace: 'tools' });
  const dhikrs = await prayerRepository.dhikrs();

  return (
    <ToolShell
      title={tools('tasbih')}
      summary={tools('tasbihDesc')}
      breadcrumbs={[
        { label: nav('home'), href: withLocale(locale, '/') },
        { label: nav('islamicTools'), href: withLocale(locale, '/tools') },
        { label: tools('tasbih') },
      ]}
    >
      <TasbihCounter dhikrs={dhikrs} locale={locale} />
    </ToolShell>
  );
}
