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
  const [districts, settings, contact, dhikrs, duas] = await Promise.all([
    prayerRepository.districts(),
    prayerRepository.settings(),
    contentRepository.contact(),
    API_ENABLED ? prayerRepository.dhikrs() : undefined,
    API_ENABLED ? prayerRepository.duas() : undefined,
  ]);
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
        contentRepository.about().then(leadershipToPirs),
        contentRepository.history().then(historyToTimeline),
      ])
    : [undefined, undefined, undefined, undefined, undefined, undefined, undefined];

  return (
    <>
      <HomeAmbience />
      <HeroSection locale={locale} todayISO={todayDhakaISO()} />
      <AboutSection locale={locale} pirs={tplPirs} />
      <HistorySection locale={locale} entries={tplTimeline} />
      <MahfilSection locale={locale} events={events} />
      <DonateSection locale={locale} />
      <InstitutionsSection locale={locale} institutions={tplInstitutions} />
      <ActivitiesSection locale={locale} activities={tplActivities} />
      <GallerySection locale={locale} items={tplGallery} />
      <NoticesSection locale={locale} notices={tplNotices} />
      <ToolsSection
        locale={locale}
        districts={districts}
        settings={settings}
        dhikrs={dhikrs}
        duas={duas}
      />
      <MembershipSection locale={locale} />
      <ContactSection locale={locale} contact={contact} />
    </>
  );
}
