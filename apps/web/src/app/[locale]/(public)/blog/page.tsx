import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { contentRepository } from '@/features/content/repository';
import { RouteHeader } from '@/components/template/primitives';
import { ShareButton } from '@/features/content/components/share-button';
import { formatDate } from '@/lib/format';
import { buildMetadata } from '@/lib/seo';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/blog'>): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: 'blogPage' });
  return buildMetadata({
    locale,
    path: '/blog',
    title: t('title'),
    description: t('summary'),
  });
}

/** Blog listing — Article rows with kind=blog. */
export default async function BlogPage({
  params,
}: PageProps<'/[locale]/blog'>) {
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: 'blogPage' });
  const posts = await contentRepository.articles.list('blog');

  return (
    <>
      <RouteHeader
        locale={locale}
        homeHref={withLocale(locale, '/')}
        kicker={t('kicker')}
        title={t('title')}
        sub={t('summary')}
      />
      <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        {posts.length === 0 ? (
          <div className="glass rounded-3xl p-8 text-center">
            <p className="text-text/60">{t('empty')}</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <article
                key={post.slug}
                className="glass card-hover overflow-hidden rounded-3xl"
              >
                {post.coverImageUrl ? (
                  <Link href={withLocale(locale, `/blog/${post.slug}`)}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- API-hosted media asset */}
                    <img
                      src={post.coverImageUrl}
                      alt=""
                      loading="lazy"
                      className="aspect-[16/9] w-full object-cover"
                    />
                  </Link>
                ) : null}
                <div className="p-5">
                  <p className="text-[12px] text-text/50">
                    {post.publishedAt
                      ? formatDate(locale, new Date(post.publishedAt))
                      : pickLocalized(post.dateLabel, locale)}
                  </p>
                  <h2 className="mt-1.5 font-display text-lg font-bold leading-snug">
                    <Link
                      href={withLocale(locale, `/blog/${post.slug}`)}
                      className="hover:underline hover:decoration-accent hover:underline-offset-4"
                    >
                      {pickLocalized(post.title, locale)}
                    </Link>
                  </h2>
                  {post.excerpt ? (
                    <p className="mt-2 line-clamp-3 text-[13.5px] leading-relaxed text-text/65">
                      {pickLocalized(post.excerpt, locale)}
                    </p>
                  ) : null}
                  {post.authorName ? (
                    <p className="mt-3 text-[12px] text-text/50">
                      {post.authorName}
                    </p>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
        <div className="mt-8 flex justify-center">
          <ShareButton />
        </div>
      </div>
    </>
  );
}
