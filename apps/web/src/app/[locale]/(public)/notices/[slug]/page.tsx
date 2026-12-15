import { notFound } from 'next/navigation';
import Link from 'next/link';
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
    ...NOTICES.map((n) => n.slug),
  ]);
  return routing.locales.flatMap((locale) =>
    [...slugs].map((slug) => ({ locale, slug })),
  );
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
    </>
  );
}
