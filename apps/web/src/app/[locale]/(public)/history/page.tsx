import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { HistoryTimeline } from '@/features/content/components/history-timeline';
import { contentRepository } from '@/features/content/repository';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';

/** History (final plan §5.3): only real dates; undated eras get period labels. */
export default async function HistoryPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const history = await getTranslations({ locale, namespace: 'history' });
  const common = await getTranslations({ locale, namespace: 'common' });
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
      <HistoryTimeline
        entries={entries}
        locale={locale}
        verifyLabel={common('verifyTag')}
      />
    </div>
  );
}
