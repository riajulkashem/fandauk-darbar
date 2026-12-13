import { getTranslations } from 'next-intl/server';
import { ToolShell } from '@/components/islamic-tools/tool-shell';
import { PatternDivider } from '@/components/ui/pattern-divider';
import { prayerRepository } from '@/features/islamic-tools/repository';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

/**
 * Duas & Quran (final plan §6/D8): approved-data-only list. Until the
 * Darbar supplies a licensed, scholar-reviewed source this renders the
 * honest empty state — dua/Quran text is never written from memory.
 */
export default async function DuasPage({
  params,
}: PageProps<'/[locale]/tools/duas'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const tools = await getTranslations({ locale, namespace: 'tools' });
  const page = await getTranslations({ locale, namespace: 'duasPage' });
  const categories = await prayerRepository.duas();

  return (
    <ToolShell
      title={tools('duas')}
      summary={tools('duasDesc')}
      breadcrumbs={[
        { label: nav('home'), href: withLocale(locale, '/') },
        { label: nav('islamicTools'), href: withLocale(locale, '/tools') },
        { label: tools('duas') },
      ]}
    >
      {categories.length > 0 ? (
        <div className="space-y-12">
          {categories.map((category) => (
            <section key={category.id} className="max-w-3xl">
              <h2 className="font-display text-2xl font-semibold text-primary">
                {pickLocalized(category.title, locale)}
              </h2>
              <div className="mt-5 space-y-8">
                {category.items.map((item) => (
                  <article key={item.id}>
                    <p
                      lang="ar"
                      dir="rtl"
                      className="text-right font-arabic text-2xl leading-loose"
                    >
                      {item.arabic}
                    </p>
                    <p className="mt-2 text-text/75">
                      {pickLocalized(item.translation, locale)}
                    </p>
                    {item.source ? (
                      <p className="mt-1 text-sm text-text/50">{item.source}</p>
                    ) : null}
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="max-w-2xl py-8 text-center">
          <PatternDivider className="mx-auto max-w-xs" />
          <h2 className="mt-6 font-display text-2xl font-semibold text-primary">
            {page('emptyTitle')}
          </h2>
          <p className="mt-2 text-text/65">{page('emptyText')}</p>
        </div>
      )}

      <section className="mt-12 max-w-2xl rounded-[20px] border border-sand bg-mint-soft/60 p-6 text-center">
        <h2 className="font-display text-xl font-semibold text-primary">
          {page('quranComingSoon')}
        </h2>
      </section>
    </ToolShell>
  );
}
