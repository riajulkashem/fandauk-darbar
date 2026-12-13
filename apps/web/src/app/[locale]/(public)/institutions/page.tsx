import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ArchFrame } from '@/components/ui/arch-frame';
import { GeometricPattern } from '@/components/ui/geometric-pattern';
import { PageHeader } from '@/components/ui/page-header';
import { mediaToneClasses } from '@/features/gallery/components/media-tile';
import type { MediaTone } from '@/features/gallery/types';
import { institutionRepository } from '@/features/institutions/repository';

const COVER_TONES: MediaTone[] = ['emerald', 'sand', 'accent'];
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
  const institutions = await institutionRepository.list();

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
        {institutions.map((institution, i) => (
          <article
            key={institution.slug}
            className="border-t border-sand py-8 first:border-t-0 first:pt-0"
          >
            <Link
              href={withLocale(locale, `/institutions/${institution.slug}`)}
              aria-label={pickLocalized(institution.name, locale)}
              className="mb-5 block max-w-md"
            >
              <ArchFrame
                className={`aspect-[16/9] bg-gradient-to-br ${mediaToneClasses[COVER_TONES[i % COVER_TONES.length]]}`}
              >
                <div className="absolute inset-0">
                  <GeometricPattern />
                </div>
              </ArchFrame>
            </Link>
            <h2 className="font-display text-2xl font-semibold text-primary sm:text-3xl">
              <Link
                href={withLocale(locale, `/institutions/${institution.slug}`)}
                className="hover:underline hover:decoration-accent hover:underline-offset-4"
              >
                {pickLocalized(institution.name, locale)}
              </Link>
            </h2>
            <p className="mt-3 max-w-2xl text-text/75">
              {pickLocalized(institution.summary, locale)}
            </p>
            <Link
              href={withLocale(locale, `/institutions/${institution.slug}`)}
              className="mt-4 inline-flex min-h-11 items-center font-medium text-primary underline decoration-sand underline-offset-4 hover:decoration-accent"
            >
              {page('readMore')}
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
