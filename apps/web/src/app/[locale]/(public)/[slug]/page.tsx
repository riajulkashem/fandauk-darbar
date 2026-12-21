import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { contentRepository } from '@/features/content/repository';
import { RichText } from '@/components/ui/rich-text';
import { RouteHeader } from '@/components/template/primitives';
import { formatDate } from '@/lib/format';
import { editorialMetadata } from '@/lib/seo';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

/**
 * Public rendering for CMS pages (Page model) at /{slug}. Static
 * routes (about, history, …) always win over this dynamic segment;
 * drafts and unknown slugs 404.
 */
export async function generateMetadata({
  params,
}: PageProps<'/[locale]/[slug]'>): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = rawLocale as Locale;
  const page = await contentRepository.pageBySlug(slug);
  if (!page) return {};
  return editorialMetadata({
    locale,
    path: `/${slug}`,
    title: page.title,
    body: page.body,
    excerpt: page.excerpt,
    seoTitle: page.seoTitle,
    seoDescription: page.seoDescription,
    coverImageUrl: page.coverImageUrl,
    seoImageUrl: page.seoImageUrl,
    publishedAt: page.publishedAt,
    updatedAt: page.updatedAt,
  });
}

export default async function CmsPageRoute({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: rawLocale, slug } = await params;
  const locale = rawLocale as Locale;
  const page = await contentRepository.pageBySlug(slug);
  if (!page) notFound();

  const excerpt = page.excerpt ? pickLocalized(page.excerpt, locale) : '';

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
        {page.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- API-hosted media asset, dimensions unknown
          <img
            src={page.coverImageUrl}
            alt=""
            className="mb-8 aspect-[16/9] w-full rounded-3xl object-cover"
          />
        ) : null}
        {excerpt ? (
          <p className="mb-6 text-[16px] leading-relaxed text-text/70">
            {excerpt}
          </p>
        ) : null}
        {page.authorName ? (
          <p className="mb-6 text-[13px] text-text/50">
            {locale === 'bn' ? 'লেখক' : 'Author'}: {page.authorName}
          </p>
        ) : null}
        <RichText
          html={pickLocalized(page.body, locale)}
          className="text-[15.5px] text-text/85"
        />
      </div>
    </>
  );
}
