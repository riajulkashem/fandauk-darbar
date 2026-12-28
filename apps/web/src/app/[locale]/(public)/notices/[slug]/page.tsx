import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { editorialMetadata } from '@/lib/seo';
import { NOTICES } from '@/lib/template-data';
import { loc } from '@/lib/template';
import { routing, type Locale } from '@/i18n/routing';
import { contentRepository } from '@/features/content/repository';
import { NoticeModalContent } from '@/components/template/sections/notices';
import { RouteHeader } from '@/components/template/primitives';
import { TplIcon } from '@/components/template/tpl-icon';
import { pickLocalized, withLocale } from '@/lib/utils';
import { API_ENABLED } from '@/lib/api';
import { noticeToTpl } from '@/lib/template-adapters';

export async function generateStaticParams() {
  const notices = await contentRepository.notices.list();
  const slugs = new Set<string>([
    ...notices.map((n) => n.slug),
    ...(API_ENABLED ? [] : NOTICES.map((n) => n.slug)),
  ]);
  return routing.locales.flatMap((locale) =>
    [...slugs].map((slug) => ({ locale, slug })),
  );
}

/** Per-notice SEO/share metadata from editorial fields (API mode). */
export async function generateMetadata({
  params,
}: PageProps<'/[locale]/notices/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const locale = (await params).locale as Locale;
  if (!API_ENABLED) return {};
  const notice = await contentRepository.notices.bySlug(slug);
  if (!notice) return {};
  return editorialMetadata({
    locale,
    path: `/notices/${slug}`,
    title: notice.title,
    body: notice.body,
    excerpt: notice.excerpt,
    seoTitle: notice.seoTitle,
    seoDescription: notice.seoDescription,
    coverImageUrl: notice.coverImageUrl,
    seoImageUrl: notice.seoImageUrl,
    type: 'article',
    publishedAt: notice.publishedAt,
  });
}

/** Notice detail — template noticeModal content as a page. */
export default async function NoticeDetailPage({
  params,
}: PageProps<'/[locale]/notices/[slug]'>) {
  const { slug } = await params;
  const locale = (await params).locale as Locale;
  const L = (v: { bn: string; en: string }) => loc(v, locale);
  // API mode: repository notice (mapped to template shape) wins.
  const repoNotice = API_ENABLED
    ? await contentRepository.notices.bySlug(slug)
    : null;
  const tplNotice = repoNotice
    ? noticeToTpl(repoNotice)
    : API_ENABLED
      ? null
      : NOTICES.find((n) => n.slug === slug);

  return (
    <>
      <RouteHeader
        locale={locale}
        homeHref={withLocale(locale, '/')}
        kicker={L({ bn: 'নোটিশ ও সংবাদ', en: 'Notices & News' })}
        title={
          tplNotice
            ? L(tplNotice.t)
            : locale === 'bn'
              ? 'নোটিশ'
              : 'Notice'
        }
      />
      <div className="mx-auto max-w-2xl px-4 pb-20 sm:px-6">
        {repoNotice?.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- API-hosted media asset
          <img
            src={repoNotice.coverImageUrl}
            alt=""
            className="mb-5 aspect-[16/9] w-full rounded-3xl object-cover"
          />
        ) : null}
        <div className="glass relative rounded-3xl p-6 sm:p-8">
          {tplNotice ? (
            <NoticeModalContent notice={tplNotice} locale={locale} />
          ) : (
            <LegacyNotice slug={slug} locale={locale} />
          )}
        </div>
        <Link
          href={withLocale(locale, '/notices')}
          className="btn-soft mt-5 !py-2.5 text-[13px]"
        >
          <TplIcon name="arrL" size={15} />{' '}
          {L({ bn: 'সব নোটিশ', en: 'All notices' })}
        </Link>
      </div>
    </>
  );
}

async function LegacyNotice({
  slug,
  locale,
}: {
  slug: string;
  locale: Locale;
}) {
  const notice = await contentRepository.notices.bySlug(slug);
  if (!notice) notFound();
  const body = pickLocalized(notice.body, locale);
  const L = (v: { bn: string; en: string }) => v[locale];
  return (
    <>
      <h2 className="text-xl leading-snug font-bold">
        {pickLocalized(notice.title, locale)}
      </h2>
      <div className="hairline my-4" />
      <div className="muted space-y-3.5 text-[14px] leading-relaxed">
        {body
          .split(/\n{2,}/)
          .filter(Boolean)
          .map((p, i) => (
            <p key={i}>{p}</p>
          ))}
      </div>
      {notice.attachments?.length ? (
        <div className="mt-5 flex flex-wrap gap-2">
          <span className="lbl !mb-0 self-center !text-[12px]">
            {L({ bn: 'সংযুক্ত ফাইল', en: 'Attachments' })}
          </span>
          {notice.attachments.map((a, i) => (
            <a
              key={i}
              href={a.href}
              target="_blank"
              rel="noreferrer"
              className="btn-soft !py-2 !text-[12.5px]"
              download
            >
              {L(a.label)}
            </a>
          ))}
        </div>
      ) : null}
    </>
  );
}
