import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { VerifyTag } from '@/components/ui/verify-tag';
import { contentRepository } from '@/features/content/repository';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

/** History (final plan §5.3): only real dates; undated eras get period labels. */
export default async function HistoryPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const history = await getTranslations({ locale, namespace: 'history' });
  const entries = await contentRepository.history();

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
              className="absolute -left-[2.65rem] top-1.5 h-4 w-4 rounded-full border-4 border-bg bg-marigold"
            />
            <p className="font-medium text-accent-ink">
              {pickLocalized(entry.dateLabel, locale)}
              {entry.verify ? <VerifyTag locale={locale} /> : null}
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-primary">
              {pickLocalized(entry.title, locale)}
            </h2>
            <p className="mt-2 text-text/75">
              {pickLocalized(entry.body, locale)}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
