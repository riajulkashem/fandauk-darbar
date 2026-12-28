import { HeroSection } from '@/components/template/sections/hero';
import { HomeAmbience } from '@/components/template/home-ambience';
import { AboutSection } from '@/components/template/sections/about';
import { HistorySection } from '@/components/template/sections/history';
import { MahfilSection } from '@/components/template/sections/mahfil';
import { DonateSection } from '@/components/template/sections/donate';
import { InstitutionsSection } from '@/components/template/sections/institutions';
import { ActivitiesSection } from '@/components/template/sections/activities';
import { GallerySection } from '@/components/template/sections/gallery';
import { NoticesSection } from '@/components/template/sections/notices';
import { ToolsSection } from '@/components/template/sections/tools';
import { MembershipSection } from '@/components/template/sections/membership';
import { ContactSection } from '@/components/template/sections/contact';
import { API_ENABLED } from '@/lib/api';
import {
  activitiesToTpl,
  albumsToGallery,
  historyToTimeline,
  institutionsToTpl,
  leadershipToPirs,
  mahfilsToEvents,
  noticesToTpl,
} from '@/lib/template-adapters';
import { activitiesRepository } from '@/features/activities/repository';
import { contentRepository } from '@/features/content/repository';
import { donationRepository } from '@/features/donations/repository';
import { galleryRepository } from '@/features/gallery/repository';
import { institutionRepository } from '@/features/institutions/repository';
import { mahfilRepository } from '@/features/mahfil/repository';
import { prayerRepository } from '@/features/islamic-tools/repository';
import { todayDhakaISO } from '@/features/islamic-tools/prayer';
import type { Locale } from '@/i18n/routing';

/**
 * Home — exact template composition (render() 'home' case):
 * hero → about → history → mahfil → donate → institutions →
 * activities → gallery → notices → tools → membership → contact.
 */
export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const [districts, settings, contact, dhikrs, duas, hero, lineage, historySection, mahfilSection, donateSection, sectionHeadings, membershipSection, contactSection, galleryMedia] =
    await Promise.all([
      prayerRepository.districts(),
      prayerRepository.settings(),
      contentRepository.contact(),
      API_ENABLED ? prayerRepository.dhikrs() : undefined,
      API_ENABLED ? prayerRepository.duas() : undefined,
      contentRepository.hero(),
      contentRepository.lineage(),
      contentRepository.historySection(),
      contentRepository.mahfilSection(),
      contentRepository.donateSection(),
      contentRepository.sectionHeadings(),
      contentRepository.membershipSection(),
      contentRepository.contactSection(),
      contentRepository.galleryMedia(),
    ]);
  // Fund-card progress: real totals only (publish_totals gated).
  const donateTotals = await donationRepository.publicTotals();
  const raisedByFund = donateTotals.publishTotals
    ? Object.fromEntries(
        donateTotals.funds.map((f) => [f.fund, Number(f.balance)]),
      )
    : undefined;
  // API mode: sections render repository data; mock mode keeps template data.
  const [
    events,
    tplNotices,
    tplInstitutions,
    tplActivities,
    tplGallery,
    tplPirs,
    tplTimeline,
  ] = API_ENABLED
    ? await Promise.all([
        mahfilRepository.list().then(mahfilsToEvents),
        contentRepository.notices.list().then(noticesToTpl),
        institutionRepository.list().then(institutionsToTpl),
        Promise.all([
          activitiesRepository.upcoming(),
          activitiesRepository.safars(),
        ]).then(([acts, safars]) => activitiesToTpl(acts, safars)),
        galleryRepository.albums().then(albumsToGallery),
        contentRepository.leadership().then((leadership) => leadershipToPirs({ leadership })),
        contentRepository.history().then(historyToTimeline),
      ])
    : [undefined, undefined, undefined, undefined, undefined, undefined, undefined];

  return (
    <>
      <HomeAmbience />
      <HeroSection locale={locale} todayISO={todayDhakaISO()} hero={hero} />
      <AboutSection locale={locale} lineage={lineage} pirs={tplPirs} />
      <HistorySection locale={locale} section={historySection} entries={tplTimeline} />
      <MahfilSection locale={locale} section={mahfilSection} events={events} />
      <DonateSection
        locale={locale}
        section={donateSection}
        raisedByFund={raisedByFund}
      />
      <InstitutionsSection
        locale={locale}
        institutions={tplInstitutions}
        heading={sectionHeadings.institutions.heading}
        stripStats={sectionHeadings.institutions.stripStats}
      />
      <ActivitiesSection
        locale={locale}
        activities={tplActivities}
        heading={sectionHeadings.activities.heading}
      />
      <GallerySection
        locale={locale}
        items={tplGallery}
        heading={sectionHeadings.gallery.heading}
        media={galleryMedia}
      />
      <NoticesSection
        locale={locale}
        notices={tplNotices}
        heading={sectionHeadings.notices.heading}
      />
      <ToolsSection
        locale={locale}
        heading={sectionHeadings.tools.heading}
        districts={districts}
        settings={settings}
        dhikrs={dhikrs}
        duas={duas}
      />
      <MembershipSection locale={locale} section={membershipSection} />
      <ContactSection locale={locale} contact={contact} section={contactSection} />
    </>
  );
}
