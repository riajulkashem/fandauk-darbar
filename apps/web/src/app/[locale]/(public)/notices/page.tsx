import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { NoticeList } from '@/features/content/components/notice-list';
import { contentRepository } from '@/features/content/repository';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';

/** Notices (final plan §5.10): newest first, category filter, pagination. */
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
      <NoticeList notices={notices} locale={locale} />
    </div>
  );
}
