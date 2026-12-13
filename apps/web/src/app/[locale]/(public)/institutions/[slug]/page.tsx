import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { SectionHeading } from '@/components/ui/section-heading';
import { Button } from '@/components/ui/button';
import { VerifyTag } from '@/components/ui/verify-tag';
import { NoticeRow } from '@/features/content/components/notice-row';
import { contentRepository } from '@/features/content/repository';
import { institutionRepository } from '@/features/institutions/repository';
import { routing, type Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

export async function generateStaticParams() {
  const institutions = await institutionRepository.list();
  return routing.locales.flatMap((locale) =>
    institutions.map((institution) => ({
      locale,
      slug: institution.slug,
    })),
  );
}

export default async function InstitutionDetailPage({
  params,
}: PageProps<'/[locale]/institutions/[slug]'>) {
  const { slug } = await params;
  const locale = (await params).locale as Locale;
  const institution = await institutionRepository.bySlug(slug);
  if (!institution) notFound();

  const nav = await getTranslations({ locale, namespace: 'nav' });
  const page = await getTranslations({
    locale,
    namespace: 'institutionsPage',
  });
  const noticesPage = await getTranslations({
    locale,
    namespace: 'noticesPage',
  });
  const related = await contentRepository.notices.byInstitution(slug);

  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader
        title={pickLocalized(institution.name, locale)}
        summary={pickLocalized(institution.summary, locale)}
        breadcrumbs={[
          { label: nav('home'), href: withLocale(locale, '/') },
          {
            label: nav('institutions'),
            href: withLocale(locale, '/institutions'),
          },
          { label: pickLocalized(institution.name, locale) },
        ]}
      />

      <section className="max-w-3xl">
        <SectionHeading title={page('overviewTitle')} className="mb-4" />
        <div className="space-y-5">
          {institution.details.map((paragraph, i) => (
            <p key={i}>{pickLocalized(paragraph, locale)}</p>
          ))}
        </div>
      </section>

      <section className="mt-14 max-w-3xl">
        <SectionHeading title={page('historyTitle')} className="mb-4" />
        <p>
          {pickLocalized(institution.historyLine, locale)}
          <VerifyTag locale={locale} />
        </p>
      </section>

      {institution.classesList.length > 0 ? (
        <section className="mt-12 max-w-3xl">
          <SectionHeading title={page('classesTitle')} className="mb-4" />
          {institution.classesVerify ? <VerifyTag locale={locale} /> : null}
          <ul className="mt-3 space-y-2">
            {institution.classesList.map((item) => (
              <li key={pickLocalized(item, 'bn')} className="flex items-center gap-3">
                <span aria-hidden="true" className="h-2 w-2 rotate-45 bg-accent" />
                <span>{pickLocalized(item, locale)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-12 max-w-3xl">
        <SectionHeading title={page('contactTitle')} className="mb-4" />
        <p>{pickLocalized(institution.contactNote, locale)}</p>
      </section>

      <section className="mt-14 max-w-4xl">
        <SectionHeading
          title={page('relatedNoticesTitle')}
          className="mb-2"
        />
        {related.length > 0 ? (
          <div className="divide-y divide-sand/70">
            {related.map((notice) => (
              <NoticeRow key={notice.id} notice={notice} locale={locale} />
            ))}
          </div>
        ) : (
          <p className="text-text/65">{noticesPage('emptyText')}</p>
        )}
      </section>

      <div className="mt-14 flex max-w-4xl flex-wrap items-center justify-between gap-4 rounded-3xl border border-sand bg-white/70 p-6">
        <p className="font-display text-xl font-semibold text-primary">
          {pickLocalized(institution.name, locale)}
        </p>
        <Button
          href={withLocale(
            locale,
            `/donate?purpose=${
              slug === 'hafizi-madrasa'
                ? 'hafizi'
                : slug === 'alia-madrasa'
                  ? 'alia'
                  : 'general'
            }`,
          )}
          variant="accent"
        >
          {page('donateFor')}
        </Button>
      </div>
    </div>
  );
}
