import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { getHistoryEntries } from '@/features/content/data';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

export default async function HistoryPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const history = await getTranslations({ locale, namespace: 'history' });
  const common = await getTranslations({ locale, namespace: 'common' });
  const entries = await getHistoryEntries();

  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader
        title={nav('history')}
        summary={history('summary')}
        breadcrumbs={[
          { label: nav('home'), href: withLocale(locale, '/') },
          { label: nav('history') },
        ]}
      />

      <ol className="relative ml-2 max-w-3xl space-y-12 border-l-2 border-sand pl-8">
        {entries.map((entry) => (
          <li key={entry.id} className="relative">
            <span
              aria-hidden="true"
              className="absolute -left-[2.65rem] top-1.5 h-4 w-4 rounded-full border-4 border-paper bg-brass"
            />
            <p className="font-medium text-brass-dark">
              {pickLocalized(entry.dateLabel, locale)}
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-forest">
              {pickLocalized(entry.title, locale)}
            </h2>
            <p className="mt-2 text-ink/75">
              {pickLocalized(entry.body, locale)}
            </p>
          </li>
        ))}
      </ol>

      <p className="mt-14 text-sm text-ink/40">{common('sampleNote')}</p>
    </div>
  );
}
