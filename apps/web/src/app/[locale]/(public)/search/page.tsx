import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { apiJson } from '@/lib/api';
import { RouteHeader } from '@/components/template/primitives';
import { TplIcon } from '@/components/template/tpl-icon';
import { buildMetadata } from '@/lib/seo';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

interface SearchResult {
  type: string;
  slug: string;
  title: Record<Locale, string>;
  excerpt: Record<Locale, string>;
  url: string;
}

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/search'>): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: 'searchPage' });
  return buildMetadata({
    locale,
    path: '/search',
    title: t('title'),
    description: t('summary'),
  });
}

/** Public site search — server-side query across editorial content. */
export default async function SearchPage({
  params,
  searchParams,
}: PageProps<'/[locale]/search'>) {
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: 'searchPage' });
  const { q } = await searchParams;
  const query = typeof q === 'string' ? q.trim() : '';

  let results: SearchResult[] = [];
  let failed = false;
  if (query.length >= 2) {
    try {
      const data = await apiJson<{ results: SearchResult[] }>(
        `/api/v1/content/search/?q=${encodeURIComponent(query)}`,
      );
      results = data.results ?? [];
    } catch {
      // Unreachable API is not "no results" — say so honestly.
      failed = true;
    }
  }

  return (
    <>
      <RouteHeader
        locale={locale}
        homeHref={withLocale(locale, '/')}
        kicker={t('title')}
        title={t('title')}
        sub={t('summary')}
      />
      <div className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
        <form
          method="get"
          className="glass flex items-center gap-2 rounded-full p-2 pl-4"
          role="search"
        >
          <TplIcon name="search" size={17} />
          <input
            name="q"
            defaultValue={query}
            placeholder={t('placeholder')}
            aria-label={t('placeholder')}
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none"
          />
          <button type="submit" className="btn-gold !px-4 !py-2 text-[13px]">
            {t('button')}
          </button>
        </form>

        {query.length >= 2 ? (
          failed ? (
            <p className="mt-10 text-center text-text/55">{t('unavailable')}</p>
          ) : results.length ? (
            <div className="mt-8 space-y-3">
              {results.map((r, i) => (
                <article
                  key={`${r.type}-${r.slug}-${i}`}
                  className="glass card-hover rounded-3xl p-5"
                >
                  <span className="chip">
                    {t(`types.${r.type}` as 'types.page')}
                  </span>
                  <h2 className="mt-2 font-display text-lg font-bold leading-snug">
                    <Link
                      href={withLocale(locale, r.url)}
                      className="hover:underline hover:decoration-accent hover:underline-offset-4"
                    >
                      {pickLocalized(r.title, locale)}
                    </Link>
                  </h2>
                  {pickLocalized(r.excerpt, locale) ? (
                    <p className="mt-1.5 line-clamp-2 text-[13.5px] text-text/65">
                      {pickLocalized(r.excerpt, locale)}
                    </p>
                  ) : null}
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-10 text-center text-text/55">{t('empty')}</p>
          )
        ) : query ? (
          <p className="mt-10 text-center text-text/55">{t('minChars')}</p>
        ) : null}
      </div>
    </>
  );
}
