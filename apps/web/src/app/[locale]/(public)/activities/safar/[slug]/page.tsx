import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ACTIVITIES } from '@/lib/template-data';
import { loc } from '@/lib/template';
import { routing, type Locale } from '@/i18n/routing';
import { SafarModalContent } from '@/components/template/sections/activities';
import { RouteHeader } from '@/components/template/primitives';
import { TplIcon } from '@/components/template/tpl-icon';
import { withLocale } from '@/lib/utils';

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    ACTIVITIES.map((a) => ({ locale, slug: a.slug })),
  );
}

/** Safar detail — template safarModal content as a page. */
export default async function SafarDetailPage({
  params,
}: PageProps<'/[locale]/activities/safar/[slug]'>) {
  const { slug } = await params;
  const locale = (await params).locale as Locale;
  const activity = ACTIVITIES.find((a) => a.slug === slug);
  if (!activity) notFound();
  const L = (v: { bn: string; en: string }) => loc(v, locale);

  return (
    <>
      <RouteHeader
        locale={locale}
        homeHref={withLocale(locale, '/')}
        kicker={L({
          bn: 'কার্যক্রম ও ইসলাহী সফর',
          en: 'Activities & Islahi Safar',
        })}
        title={L(activity.t)}
      />
      <div className="mx-auto max-w-2xl px-4 pb-20 sm:px-6">
        <div className="glass relative rounded-3xl p-6 sm:p-8">
          <SafarModalContent activity={activity} locale={locale} />
        </div>
        <Link
          href={withLocale(locale, '/activities')}
          className="btn-soft mt-5 !py-2.5 text-[13px]"
        >
          <TplIcon name="arrL" size={15} />{' '}
          {L({ bn: 'সব কার্যক্রম', en: 'All activities' })}
        </Link>
      </div>
    </>
  );
}
