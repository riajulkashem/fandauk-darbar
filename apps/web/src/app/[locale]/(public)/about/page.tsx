import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { SectionHeading } from '@/components/ui/section-heading';
import { PatternDivider } from '@/components/ui/pattern-divider';
import { VerifyTag } from '@/components/ui/verify-tag';
import { contentRepository } from '@/features/content/repository';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

/** About (final plan §5.2): intro → location → leadership → aims → organisations. */
export default async function AboutPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const about = await getTranslations({ locale, namespace: 'about' });
  const content = await contentRepository.about();

  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader
        title={nav('about')}
        summary={about('summary')}
        breadcrumbs={[
          { label: nav('home'), href: withLocale(locale, '/') },
          { label: nav('about') },
        ]}
      />

      <div className="max-w-3xl space-y-5 text-lg">
        {content.intro.map((paragraph, i) => (
          <p key={i}>{pickLocalized(paragraph, locale)}</p>
        ))}
      </div>

      <section className="mt-12 max-w-3xl">
        <SectionHeading title={about('locationTitle')} className="mb-4" />
        {content.location.map((paragraph, i) => (
          <p key={i}>{pickLocalized(paragraph, locale)}</p>
        ))}
      </section>

      <section className="mt-12 max-w-3xl">
        <SectionHeading title={about('leadershipTitle')} className="mb-4" />
        {content.leadership.map((entry) => (
          <div key={pickLocalized(entry.name, 'bn')}>
            <p className="font-display text-xl font-semibold text-primary">
              {pickLocalized(entry.name, locale)}
              {entry.verify ? <VerifyTag locale={locale} /> : null}
            </p>
            <p className="mt-1 text-text/70">
              {pickLocalized(entry.role, locale)}
            </p>
          </div>
        ))}
      </section>

      <section className="mt-12 max-w-3xl">
        <SectionHeading title={about('aimsTitle')} className="mb-4" />
        {content.aims.map((aim, i) => (
          <p key={i} className="font-display text-xl leading-relaxed">
            {pickLocalized(aim, locale)}
          </p>
        ))}
      </section>

      <section className="mt-12 max-w-3xl">
        <SectionHeading title={about('organisationsTitle')} className="mb-4" />
        <ul className="space-y-2">
          {content.organisations.map((org) => (
            <li key={pickLocalized(org, 'bn')} className="flex items-center gap-3">
              <span aria-hidden="true" className="h-2 w-2 rotate-45 bg-accent" />
              <span>{pickLocalized(org, locale)}</span>
            </li>
          ))}
        </ul>
      </section>

      <PatternDivider className="mt-14" />
    </div>
  );
}
