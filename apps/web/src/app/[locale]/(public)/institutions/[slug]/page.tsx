import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { buildMetadata } from '@/lib/seo';
import { INSTITUTIONS } from '@/lib/template-data';
import { loc } from '@/lib/template';
import { routing, type Locale } from '@/i18n/routing';
import { FUND_TO_PURPOSE } from '@/features/donations/fund-map';
import { InstitutionModalContent } from '@/components/template/sections/institutions';
import { RouteHeader } from '@/components/template/primitives';
import { TplIcon } from '@/components/template/tpl-icon';
import { withLocale } from '@/lib/utils';
import { API_ENABLED } from '@/lib/api';
import { institutionToTpl } from '@/lib/template-adapters';
import { institutionRepository } from '@/features/institutions/repository';

export function generateStaticParams() {
  // API mode: slugs come from the CMS at runtime (dynamic), never from
  // template data — deleted records must 404, not resurrect.
  if (API_ENABLED) return [];
  return routing.locales.flatMap((locale) =>
    INSTITUTIONS.map((inst) => ({ locale, slug: inst.slug })),
  );
}

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/institutions/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const locale = (await params).locale as Locale;
  const L = (v: { bn: string; en: string }) => loc(v, locale);
  const inst = API_ENABLED
    ? await institutionRepository.bySlug(slug)
    : null;
  if (!inst) return {};
  return buildMetadata({
    locale,
    path: `/institutions/${slug}`,
    title: L(inst.name),
    description: L(inst.summary) || undefined,
  });
}

/** Institution detail — template instModal content as a page. */
export default async function InstitutionDetailPage({
  params,
}: PageProps<'/[locale]/institutions/[slug]'>) {
  const { slug } = await params;
  const locale = (await params).locale as Locale;
  // API mode: repository record first (mapped to the template shape);
  // mock mode keeps the exact template institutions.
  const repoInst = API_ENABLED
    ? await institutionRepository.bySlug(slug)
    : null;
  const inst = repoInst
    ? institutionToTpl(repoInst)
    : API_ENABLED
      ? null
      : INSTITUTIONS.find((i) => i.slug === slug);
  if (!inst) notFound();
  const L = (v: { bn: string; en: string }) => loc(v, locale);

  return (
    <>
      <RouteHeader
        locale={locale}
        homeHref={withLocale(locale, '/')}
        kicker={L({ bn: 'প্রতিষ্ঠান ও সমাজকল্যাণ', en: 'Institutions & Welfare' })}
        title={L(inst.t)}
      />
      <div className="mx-auto max-w-4xl px-4 pb-20 sm:px-6">
        {repoInst?.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- API-hosted media asset
          <img
            src={repoInst.coverImageUrl}
            alt=""
            className="mb-5 aspect-[21/9] w-full rounded-3xl object-cover"
          />
        ) : null}
        <div className="glass relative rounded-3xl p-6 sm:p-8">
          <InstitutionModalContent
            inst={inst}
            locale={locale}
            onSupportHref={withLocale(
              locale,
              `/donate?purpose=${FUND_TO_PURPOSE[inst.fund as keyof typeof FUND_TO_PURPOSE]}`,
            )}
          />
        </div>
        <Link
          href={withLocale(locale, '/institutions')}
          className="btn-soft mt-5 !py-2.5 text-[13px]"
        >
          <TplIcon name="arrL" size={15} />{' '}
          {L({ bn: 'সব প্রতিষ্ঠান', en: 'All institutions' })}
        </Link>
      </div>
    </>
  );
}
