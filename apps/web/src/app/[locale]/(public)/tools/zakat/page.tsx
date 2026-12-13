import { getTranslations } from 'next-intl/server';
import { ToolShell } from '@/components/islamic-tools/tool-shell';
import { ZakatCalculator } from '@/features/islamic-tools/components/zakat-calculator';
import { parseISODate } from '@/features/islamic-tools/prayer';
import { prayerRepository } from '@/features/islamic-tools/repository';
import type { Locale } from '@/i18n/routing';
import { formatDate } from '@/lib/format';
import { withLocale } from '@/lib/utils';

/** Zakat calculator (final plan §6): nisab-aware, rates from settings. */
export default async function ZakatPage({
  params,
}: PageProps<'/[locale]/tools/zakat'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const tools = await getTranslations({ locale, namespace: 'tools' });
  const settings = await prayerRepository.settings();

  return (
    <ToolShell
      title={tools('zakat')}
      summary={tools('zakatDesc')}
      breadcrumbs={[
        { label: nav('home'), href: withLocale(locale, '/') },
        { label: nav('islamicTools'), href: withLocale(locale, '/tools') },
        { label: tools('zakat') },
      ]}
    >
      <ZakatCalculator
        rates={settings.nisab}
        updatedOnLabel={formatDate(
          locale,
          parseISODate(settings.nisab.updatedOnISO),
        )}
        locale={locale}
      />
    </ToolShell>
  );
}
