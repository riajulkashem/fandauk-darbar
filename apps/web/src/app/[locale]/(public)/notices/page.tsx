import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { PatternDivider } from '@/components/ui/pattern-divider';
import { NoticeRow } from '@/features/content/components/notice-row';
import { getAllNotices } from '@/features/content/data';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';

export default async function NoticesPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const page = await getTranslations({ locale, namespace: 'noticesPage' });
  const notices = await getAllNotices();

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
          <h2 className="mt-6 font-display text-2xl font-semibold text-forest">
            {page('emptyTitle')}
          </h2>
          <p className="mt-2 text-ink/65">{page('emptyText')}</p>
        </div>
      )}
    </div>
  );
}
