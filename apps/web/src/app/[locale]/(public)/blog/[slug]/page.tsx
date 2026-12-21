import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { contentRepository } from '@/features/content/repository';
import { RichText } from '@/components/ui/rich-text';
import { ShareButton } from '@/features/content/components/share-button';
import { RouteHeader } from '@/components/template/primitives';
import { TplIcon } from '@/components/template/tpl-icon';
import { formatDate } from '@/lib/format';
import { editorialMetadata } from '@/lib/seo';
import { routing, type Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

export async function generateStaticParams() {
  const posts = await contentRepository.articles.list('blog');
  return routing.locales.flatMap((locale) =>
    posts.map((p) => ({ locale, slug: p.slug })),
  );
}

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/blog/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const locale = (await params).locale as Locale;
  const post = await contentRepository.articles.bySlug(slug);
  if (!post || post.kind !== 'blog') return {};
  return editorialMetadata({
    locale,
    path: `/blog/${slug}`,
    title: post.title,
    body: post.body,
    excerpt: post.excerpt,
    seoTitle: post.seoTitle,
    seoDescription: post.seoDescription,
    coverImageUrl: post.coverImageUrl,
    seoImageUrl: post.seoImageUrl,
    type: 'article',
    publishedAt: post.publishedAt,
  });
}

/** Blog detail — Article (kind=blog) with cover, author, tags, share. */
export default async function BlogDetailPage({
  params,
}: PageProps<'/[locale]/blog/[slug]'>) {
  const { slug } = await params;
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: 'blogPage' });
  const post = await contentRepository.articles.bySlug(slug);
  if (!post || post.kind !== 'blog') notFound();

  const excerpt = post.excerpt ? pickLocalized(post.excerpt, locale) : '';
  const dateText = post.publishedAt
    ? formatDate(locale, new Date(post.publishedAt))
    : pickLocalized(post.dateLabel, locale);

  return (
    <>
      <RouteHeader
        locale={locale}
        homeHref={withLocale(locale, '/')}
        kicker={t('kicker')}
        title={pickLocalized(post.title, locale)}
        sub={dateText}
      />
      <div className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
        {post.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- API-hosted media asset
          <img
            src={post.coverImageUrl}
            alt=""
            className="mb-8 aspect-[16/9] w-full rounded-3xl object-cover"
          />
        ) : null}
        {excerpt ? (
          <p className="mb-6 text-[16px] leading-relaxed text-text/70">
            {excerpt}
          </p>
        ) : null}
        <RichText
          html={pickLocalized(post.body, locale)}
          className="text-[15.5px] text-text/85"
        />
        {post.tags?.length ? (
          <div className="mt-8 flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <span key={tag.slug} className="chip">
                {pickLocalized(tag.name, locale)}
              </span>
            ))}
          </div>
        ) : null}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--glass-border)] pt-5">
          <p className="text-[13px] text-text/55">
            {dateText}
            {post.authorName ? ` · ${post.authorName}` : ''}
          </p>
          <ShareButton />
        </div>
        <Link
          href={withLocale(locale, '/blog')}
          className="btn-soft mt-5 !py-2.5 text-[13px]"
        >
          <TplIcon name="arrL" size={15} /> {t('allPosts')}
        </Link>
      </div>
    </>
  );
}
