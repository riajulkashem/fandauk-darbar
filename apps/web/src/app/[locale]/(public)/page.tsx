import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { PrayerStrip } from '@/components/islamic-tools/prayer-strip';
import { GeometricPattern } from '@/components/ui/geometric-pattern';
import { Button } from '@/components/ui/button';
import { SectionHeading } from '@/components/ui/section-heading';
import { PatternDivider } from '@/components/ui/pattern-divider';
import { getTodayPrayers } from '@/features/islamic-tools/data';
import { getNextMahfil } from '@/features/mahfil/data';
import { MahfilCard } from '@/features/mahfil/components/mahfil-card';
import { getLatestNotices } from '@/features/content/data';
import { NoticeRow } from '@/features/content/components/notice-row';
import { getInstitutions } from '@/features/institutions/data';
import { donationPurposes } from '@/features/donations/data';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

const TOOL_LINKS = [
  { key: 'prayerTimes', path: '/tools/prayer-times' },
  { key: 'hijri', path: '/tools/hijri' },
  { key: 'qibla', path: '/tools/qibla' },
  { key: 'zakat', path: '/tools/zakat' },
  { key: 'tasbih', path: '/tools/tasbih' },
  { key: 'duas', path: '/tools/duas' },
] as const;

/**
 * Home (website-plan §5.1) — M1 skeleton: hero with pattern poster
 * (Three.js dome arrives in M5), prayer strip, next mahfil, notices,
 * donate band, institutions teaser, tools row. All sample-data driven.
 */
export default async function HomePage({
  params,
}: PageProps<'/[locale]'>) {
  // Layout already 404s unsupported locales; narrow string → Locale here.
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: 'home' });
  const tools = await getTranslations({ locale, namespace: 'tools' });
  const purposes = await getTranslations({
    locale,
    namespace: 'donations.purposes',
  });
  const common = await getTranslations({ locale, namespace: 'common' });

  const [prayers, nextMahfil, notices, institutions] = await Promise.all([
    getTodayPrayers(),
    getNextMahfil(),
    getLatestNotices(3),
    getInstitutions(),
  ]);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-2/3 text-forest/10 md:block"
        >
          <GeometricPattern />
        </div>
        <div className="shell relative py-14 sm:py-20">
          <h1 className="max-w-2xl font-display text-4xl font-bold leading-tight text-forest sm:text-6xl">
            {t('title')}
          </h1>
          <p className="mt-5 max-w-xl text-lg text-ink/70">{t('subtitle')}</p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Button href={withLocale(locale, '/donate')} variant="brass" size="lg">
              {t('ctaDonate')}
            </Button>
            <Link
              href="#next-mahfil"
              className="inline-flex min-h-11 items-center font-medium text-forest underline decoration-sand underline-offset-4 hover:decoration-brass"
            >
              {t('ctaMahfil')}
            </Link>
          </div>
          <p className="mt-6 text-sm text-ink/40">{common('sampleNote')}</p>
        </div>
      </section>

      {/* Today's prayers — overlaps the hero (plan §1 layout) */}
      <div className="shell relative z-10 -mt-2">
        <PrayerStrip data={prayers} locale={locale} />
      </div>

      {/* Next mahfil */}
      <section id="next-mahfil" className="shell scroll-mt-24 py-14">
        <SectionHeading title={t('nextMahfilTitle')} className="mb-6" />
        {nextMahfil ? (
          <MahfilCard mahfil={nextMahfil} locale={locale} />
        ) : (
          <p className="text-ink/70">{t('noMahfil')}</p>
        )}
      </section>

      <div className="shell">
        <PatternDivider />
      </div>

      {/* Latest notices */}
      <section className="shell py-14">
        <SectionHeading
          title={t('noticesTitle')}
          href={withLocale(locale, '/notices')}
          hrefLabel={t('seeAllNotices')}
          className="mb-2"
        />
        <div className="divide-y divide-sand/70">
          {notices.map((notice) => (
            <NoticeRow key={notice.id} notice={notice} locale={locale} />
          ))}
        </div>
      </section>

      {/* Donate band */}
      <section className="relative overflow-hidden bg-forest-deep text-paper">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 text-paper/10"
        >
          <GeometricPattern />
        </div>
        <div className="shell relative py-14 sm:py-16">
          <h2 className="max-w-2xl font-display text-3xl font-semibold sm:text-4xl">
            {t('donateBandTitle')}
          </h2>
          <p className="mt-3 max-w-xl text-paper/75">{t('donateBandText')}</p>
          <ul className="mt-6 flex flex-wrap gap-2" aria-label={t('ctaDonate')}>
            {donationPurposes.map((purpose) => (
              <li key={purpose}>
                <Link
                  href={withLocale(locale, '/donate')}
                  className="inline-flex min-h-11 items-center rounded-full border border-paper/40 px-4 py-2 text-sm font-medium hover:border-brass hover:text-brass"
                >
                  {purposes(purpose)}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <Button href={withLocale(locale, '/donate')} variant="brass" size="lg">
              {t('ctaDonate')}
            </Button>
          </div>
        </div>
      </section>

      {/* Institutions teaser */}
      <section className="shell py-14">
        <SectionHeading title={t('institutionsTitle')} className="mb-8" />
        <div className="grid gap-8 sm:grid-cols-3">
          {institutions.map((institution) => (
            <div key={institution.slug}>
              <h3 className="font-display text-xl font-semibold text-forest">
                <Link
                  href={withLocale(locale, `/institutions/${institution.slug}`)}
                  className="hover:underline hover:decoration-brass hover:underline-offset-4"
                >
                  {pickLocalized(institution.name, locale)}
                </Link>
              </h3>
              <p className="mt-2 text-ink/70">
                {pickLocalized(institution.summary, locale)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="shell">
        <PatternDivider />
      </div>

      {/* Islamic tools */}
      <section className="shell py-14">
        <SectionHeading title={tools('title')} className="mb-8" />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOL_LINKS.map(({ key, path }) => (
            <li key={key}>
              <Link
                href={withLocale(locale, path)}
                className="block h-full rounded-3xl border border-sand bg-white/70 p-5 transition-colors hover:border-forest/40"
              >
                <span className="font-display text-lg font-semibold text-forest">
                  {tools(key)}
                </span>
                <span className="mt-1 block text-ink/65">
                  {tools(`${key}Desc`)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
