import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { PrayerStrip } from '@/components/islamic-tools/prayer-strip';
import { ToolLinkCard } from '@/components/islamic-tools/tool-link-card';
import { HeroDome } from '@/components/three/hero-dome';
import { Reveal } from '@/components/motion/reveal';
import { ArchFrame } from '@/components/ui/arch-frame';
import { GeometricPattern } from '@/components/ui/geometric-pattern';
import { Button } from '@/components/ui/button';
import { SectionHeading } from '@/components/ui/section-heading';
import { PatternDivider } from '@/components/ui/pattern-divider';
import { prayerRepository } from '@/features/islamic-tools/repository';
import { mahfilRepository } from '@/features/mahfil/repository';
import { MahfilTicket } from '@/features/mahfil/components/mahfil-ticket';
import { dateParts } from '@/lib/format';
import { contentRepository } from '@/features/content/repository';
import { NoticeRow } from '@/features/content/components/notice-row';
import { institutionRepository } from '@/features/institutions/repository';
import { donationRepository } from '@/features/donations/repository';
import { GalleryPreview } from '@/features/gallery/components/gallery-preview';
import { mediaToneClasses } from '@/features/gallery/components/media-tile';
import type { MediaTone } from '@/features/gallery/types';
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

const INSTITUTION_TONES: MediaTone[] = ['emerald', 'sand', 'accent'];

/**
 * Home (final website-plan §5.1): hero (static pattern poster — Three.js
 * arrives in M8) → overlapping PrayerStrip → next mahfil → introduction →
 * institutions → notices → gallery preview → donate band → tools row.
 */
export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  // Root [locale] layout already 404s unsupported locales; narrow here.
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: 'home' });
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const tools = await getTranslations({ locale, namespace: 'tools' });
  const purposes = await getTranslations({
    locale,
    namespace: 'donations.purposes',
  });
  const common = await getTranslations({ locale, namespace: 'common' });
  const mahfilPage = await getTranslations({ locale, namespace: 'mahfilPage' });

  const [prayers, nextMahfil, notices, institutions, intro, purposeIds] =
    await Promise.all([
      prayerRepository.today(),
      mahfilRepository.next(),
      contentRepository.notices.latest(3),
      institutionRepository.list(),
      contentRepository.homeIntro(),
      donationRepository.purposes(),
    ]);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <HeroDome />
        <div className="shell relative pb-28 pt-14 sm:pt-20">
          <p className="font-display text-lg font-semibold text-accent-ink">
            {t('eyebrow')}
          </p>
          <h1 className="mt-3 max-w-2xl font-display text-4xl font-bold leading-tight text-primary sm:text-6xl">
            {t('title')}
          </h1>
          <p className="mt-5 max-w-xl text-lg text-text/70">{t('subtitle')}</p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Button
              href={withLocale(locale, '/donate')}
              variant="accent"
              size="lg"
            >
              {t('ctaDonate')}
            </Button>
            <Link
              href={withLocale(locale, '/mahfil')}
              className="inline-flex min-h-11 items-center font-medium text-primary underline decoration-sand underline-offset-4 hover:decoration-accent"
            >
              {t('ctaMahfil')}
            </Link>
          </div>
          <p className="mt-6 text-sm text-text/40">{common('sampleNote')}</p>
        </div>
      </section>

      {/* Today's prayers — overlaps the hero's bottom edge (plan §5.1) */}
      <div className="shell relative z-10 -mt-20">
        <Reveal>
          <PrayerStrip data={prayers} locale={locale} />
        </Reveal>
      </div>

      {/* Next mahfil */}
      <section id="next-mahfil" className="shell scroll-mt-24 py-14">
        <Reveal>
        <SectionHeading title={t('nextMahfilTitle')} className="mb-6" />
        {nextMahfil ? (
          <MahfilTicket
            title={pickLocalized(nextMahfil.title, locale)}
            weekdayLabel={dateParts(locale, new Date(`${nextMahfil.dateISO}T12:00:00+06:00`)).weekday}
            dayLabel={dateParts(locale, new Date(`${nextMahfil.dateISO}T12:00:00+06:00`)).day}
            monthLabel={dateParts(locale, new Date(`${nextMahfil.dateISO}T12:00:00+06:00`)).month}
            venue={pickLocalized(nextMahfil.venue, locale)}
            timeLabel={nextMahfil.timeLabel}
            districtLabel={pickLocalized(nextMahfil.districtLabel, locale)}
            status={nextMahfil.status}
            statusLabel={mahfilPage(`status.${nextMahfil.status}`)}
            bookLabel={mahfilPage('bookSlot')}
            bookHref={
              nextMahfil.slotId
                ? withLocale(locale, `/mahfil/book?slot=${nextMahfil.slotId}`)
                : undefined
            }
            verifyLabel={nextMahfil.verify ? common('verifyTag') : undefined}
          />
        ) : (
          <p className="text-text/70">{t('noMahfil')}</p>
        )}
        </Reveal>
      </section>

      <div className="shell">
        <PatternDivider />
      </div>

      {/* Introduction (final plan §5.1.4) */}
      <section className="shell py-14">
        <p className="max-w-3xl font-display text-2xl leading-snug text-text">
          {pickLocalized(intro, locale)}
        </p>
        <Link
          href={withLocale(locale, '/about')}
          className="mt-4 inline-flex min-h-11 items-center font-medium text-primary underline decoration-sand underline-offset-4 hover:decoration-accent"
        >
          {t('introLink')}
        </Link>
      </section>

      {/* Institutions */}
      <section className="shell pb-14">
        <SectionHeading title={t('institutionsTitle')} className="mb-8" />
        <div className="grid gap-8 sm:grid-cols-3">
          {institutions.map((institution, i) => (
            <Reveal key={institution.slug} delay={i * 0.07}>
            <div>
              <Link
                href={withLocale(locale, `/institutions/${institution.slug}`)}
                aria-label={pickLocalized(institution.name, locale)}
                className="block"
              >
                <ArchFrame
                  className={`aspect-[16/10] bg-gradient-to-br ${mediaToneClasses[INSTITUTION_TONES[i % INSTITUTION_TONES.length]]}`}
                >
                  <div className="absolute inset-0">
                    <GeometricPattern />
                  </div>
                </ArchFrame>
              </Link>
              <h3 className="mt-3 font-display text-xl font-semibold text-primary">
                <Link
                  href={withLocale(locale, `/institutions/${institution.slug}`)}
                  className="hover:underline hover:decoration-accent hover:underline-offset-4"
                >
                  {pickLocalized(institution.name, locale)}
                </Link>
              </h3>
              <p className="mt-2 text-text/70">
                {pickLocalized(institution.summary, locale)}
              </p>
            </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Latest notices */}
      <section className="shell pb-14">
        <SectionHeading
          title={t('noticesTitle')}
          href={withLocale(locale, '/notices')}
          hrefLabel={t('seeAllNotices')}
          className="mb-2"
        />
        <Reveal>
        <div className="divide-y divide-sand/70">
          {notices.map((notice) => (
            <NoticeRow key={notice.id} notice={notice} locale={locale} />
          ))}
        </div>
        </Reveal>
      </section>

      {/* Gallery preview */}
      <section className="shell pb-14">
        <SectionHeading
          title={nav('gallery')}
          href={withLocale(locale, '/gallery')}
          hrefLabel={t('seeAllGallery')}
          className="mb-6"
        />
        <Reveal>
          <GalleryPreview locale={locale} />
        </Reveal>
      </section>

      {/* Donation band */}
      <section className="relative overflow-hidden bg-night text-bg">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 text-bg/10"
        >
          <GeometricPattern />
        </div>
        <div className="shell relative py-14 sm:py-16">
          <Reveal>
          <h2 className="max-w-2xl font-display text-3xl font-semibold sm:text-4xl">
            {t('donateBandTitle')}
          </h2>
          <p className="mt-3 max-w-xl text-bg/75">{t('donateBandText')}</p>
          <ul className="mt-6 flex flex-wrap gap-2" aria-label={t('ctaDonate')}>
            {purposeIds.map((purpose) => (
              <li key={purpose}>
                <Link
                  href={withLocale(locale, `/donate?purpose=${purpose}`)}
                  className="inline-flex min-h-11 items-center rounded-full border border-bg/40 px-4 py-2 text-sm font-medium hover:border-accent hover:text-accent"
                >
                  {purposes(purpose)}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <Button
              href={withLocale(locale, '/donate')}
              variant="accent"
              size="lg"
            >
              {t('ctaDonate')}
            </Button>
          </div>
          </Reveal>
        </div>
      </section>

      {/* Islamic tools */}
      <section className="shell py-14">
        <SectionHeading title={tools('title')} className="mb-8" />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOL_LINKS.map(({ key, path }, i) => (
            <li key={key}>
              <Reveal delay={i * 0.07} className="h-full">
              <ToolLinkCard
                title={tools(key)}
                description={tools(`${key}Desc`)}
                href={withLocale(locale, path)}
                tint={i % 2 === 0 ? 'mint' : 'marigold'}
              />
              </Reveal>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
