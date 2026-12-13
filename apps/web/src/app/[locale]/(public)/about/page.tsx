import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { PatternDivider } from '@/components/ui/pattern-divider';
import { getAboutContent } from '@/features/content/data';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

export default async function AboutPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const about = await getTranslations({ locale, namespace: 'about' });
  const common = await getTranslations({ locale, namespace: 'common' });
  const content = await getAboutContent();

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

      {content.sections.map((section) => (
        <section key={pickLocalized(section.heading, 'bn')} className="mt-12">
          <h2 className="font-display text-2xl font-semibold text-forest sm:text-3xl">
            {pickLocalized(section.heading, locale)}
          </h2>
          <div className="mt-4 max-w-3xl space-y-5">
            {section.paragraphs.map((paragraph, i) => (
              <p key={i}>{pickLocalized(paragraph, locale)}</p>
            ))}
          </div>
        </section>
      ))}

      <PatternDivider className="mt-14" />
      <p className="mt-4 text-sm text-ink/40">{common('sampleNote')}</p>
    </div>
  );
}
