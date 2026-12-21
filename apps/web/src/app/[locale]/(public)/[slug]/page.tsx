import { notFound } from 'next/navigation';
import { contentRepository } from '@/features/content/repository';
import { RichText } from '@/components/ui/rich-text';
import { RouteHeader } from '@/components/template/primitives';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

/**
 * Public rendering for CMS pages (Page model) at /{slug}. Static
 * routes (about, history, …) always win over this dynamic segment;
 * drafts and unknown slugs 404.
 */
export default async function CmsPageRoute({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: rawLocale, slug } = await params;
  const locale = rawLocale as Locale;
  const page = await contentRepository.pageBySlug(slug);
  if (!page) notFound();

  return (
    <>
      <RouteHeader
        locale={locale}
        homeHref={withLocale(locale, '/')}
        kicker={locale === 'bn' ? 'ওয়েবসাইট পেজ' : 'Website page'}
        title={pickLocalized(page.title, locale)}
        sub={
          page.updatedAt
            ? `${locale === 'bn' ? 'হালনাগাদ' : 'Updated'}: ${formatDate(locale, new Date(page.updatedAt))}`
            : ''
        }
      />
      <div className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
        <RichText
          html={pickLocalized(page.body, locale)}
          className="text-[15.5px] text-text/85"
        />
      </div>
    </>
  );
}
