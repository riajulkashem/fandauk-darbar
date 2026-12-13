import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { PatternDivider } from '@/components/ui/pattern-divider';
import { NoticeRow } from '@/features/content/components/notice-row';
import { contentRepository } from '@/features/content/repository';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';

/** Notices list (final plan §5.10): newest first, pinned on top. */
export default async function NoticesPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const page = await getTranslations({ locale, namespace: 'noticesPage' });
  const notices = await contentRepository.notices.list();

  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader
        title={nav('notices')}
        summary={page('summary')}
        breadcrumbs={[
          { label: nav('home'), href: withLocale(locale, '/') },
          { label: nav('notices') },
        ]}
      />

      {notices.length > 0 ? (
        <div className="max-w-4xl divide-y divide-sand/70">
          {notices.map((notice) => (
            <NoticeRow key={notice.id} notice={notice} locale={locale} />
          ))}
        </div>
      ) : (
        <div className="max-w-2xl py-10 text-center">
          <PatternDivider className="mx-auto max-w-xs" />
          <h2 className="mt-6 font-display text-2xl font-semibold text-primary">
            {page('emptyTitle')}
          </h2>
          <p className="mt-2 text-text/65">{page('emptyText')}</p>
        </div>
      )}
    </div>
  );
}
