import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { getInstitutions } from '@/features/institutions/data';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

export default async function InstitutionsPage({
  params,
}: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const page = await getTranslations({
    locale,
    namespace: 'institutionsPage',
  });
  const institutions = await getInstitutions();

  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader
        title={nav('institutions')}
        summary={page('summary')}
        breadcrumbs={[
          { label: nav('home'), href: withLocale(locale, '/') },
          { label: nav('institutions') },
        ]}
      />

      <div className="max-w-4xl">
        {institutions.map((institution) => (
          <article
            key={institution.slug}
            className="border-t border-sand py-8 first:border-t-0 first:pt-0"
          >
            <h2 className="font-display text-2xl font-semibold text-forest sm:text-3xl">
              <Link
                href={withLocale(locale, `/institutions/${institution.slug}`)}
                className="hover:underline hover:decoration-brass hover:underline-offset-4"
              >
                {pickLocalized(institution.name, locale)}
              </Link>
            </h2>
            <p className="mt-3 max-w-2xl text-ink/75">
              {pickLocalized(institution.summary, locale)}
            </p>
            <Link
              href={withLocale(locale, `/institutions/${institution.slug}`)}
              className="mt-4 inline-flex min-h-11 items-center font-medium text-forest underline decoration-sand underline-offset-4 hover:decoration-brass"
            >
              {page('readMore')}
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
