import { getTranslations } from 'next-intl/server';
import { FileText, Images, Megaphone, NotebookPen } from 'lucide-react';
import {
  AdminPageHeader,
  RestrictedPanel,
  StatCard,
} from '@/features/admin/components/admin-ui';
import { ContentCms } from '@/features/admin/components/content-cms';
import { visibleModules } from '@/features/admin/access';
import { adminRepository, moduleBlocked } from '@/features/admin/repository';
import { getCurrentAdminRole } from '@/features/admin/session';
import type { AdminModule } from '@/features/admin/types';
import type { Locale } from '@/i18n/routing';
import { formatNumber } from '@/lib/format';
import { pickLocalized } from '@/lib/utils';

/**
 * Website CMS (traditional dashboard style): one workspace covering
 * every public feature — site map/overview, custom pages, notices,
 * gallery & media uploads, home/about text, history timeline and
 * contact details — with drag-to-reorder lists and a dropzone uploader.
 * Features managed by their own admin modules (mahfil, safar, accounts…)
 * are linked from the site map with role-aware visibility.
 */
export default async function AdminContentPage({
  params,
}: PageProps<'/[locale]/admin/content'>) {
  const locale = (await params).locale as Locale;
  const role = await getCurrentAdminRole();
  const t = await getTranslations({ locale, namespace: 'admin' });

  if (moduleBlocked(role, 'content')) {
    return (
      <section>
        <AdminPageHeader title={t('content.title')} summary={t('content.subtitle')} />
        <RestrictedPanel locale={locale} />
      </section>
    );
  }

  const [pages, notices, albums, contact, about, history, historySection, homeIntro, hero, lineage, leadership, sectionHeadings, contactSection, galleryMedia, mahfils, activities, institutions] =
    await Promise.all([
      adminRepository.contentPages(role),
      adminRepository.notices(role),
      adminRepository.albums(role),
      adminRepository.contactInfo(role),
      adminRepository.aboutContent(role),
      adminRepository.historyEntries(role),
      adminRepository.historySection(role),
      adminRepository.homeIntro(role),
      adminRepository.hero(role),
      adminRepository.lineage(role),
      adminRepository.leadership(role),
      adminRepository.sectionHeadings(role),
      adminRepository.contactSection(role),
      adminRepository.galleryMedia(role),
      adminRepository.mahfils(),
      adminRepository.activities(),
      adminRepository.institutions(role),
    ]);

  const visible = new Set<AdminModule>(visibleModules(role));
  const modules: AdminModule[] = [
    'dashboard',
    'accounts',
    'donations',
    'mahfil',
    'members',
    'safar',
    'activities',
    'institutions',
    'content',
    'inbox',
    'messages',
    'users',
    'settings',
    'audit',
    'profile',
  ];
  const canManage = Object.fromEntries(modules.map((m) => [m, visible.has(m)])) as Record<
    AdminModule,
    boolean
  >;

  const publishedPages = pages.filter((p) => p.status === 'published').length;
  const draftPages = pages.length - publishedPages;
  const totalMedia = albums.reduce((s, a) => s + a.media.length, 0);
  const pinnedNotices = notices.filter((n) => n.pinned).length;

  // Composite payloads may come back as {} when unseeded in API mode.
  const safeAbout =
    about && Array.isArray(about.intro) && Array.isArray(about.leadership) ? about : null;
  const safeHomeIntro =
    homeIntro && typeof homeIntro.bn === 'string' ? homeIntro : { bn: '', en: '' };
  const safeHistory = Array.isArray(history) ? history : [];
  const safeContact =
    contact && contact.address && typeof contact.address.bn === 'string' ? contact : null;

  return (
    <section>
      <AdminPageHeader title={t('content.title')} summary={t('content.subtitle')} />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t('content.kpiPages')}
          value={formatNumber(locale, pages.length)}
          hint={`${formatNumber(locale, publishedPages)} ${t('status.published')} · ${formatNumber(locale, draftPages)} ${t('status.draft')}`}
          compact
          icon={<FileText size={18} />}
          tone="emerald"
        />
        <StatCard
          label={t('content.kpiNotices')}
          value={formatNumber(locale, notices.length)}
          hint={`${formatNumber(locale, pinnedNotices)} ${t('content.pinned')}`}
          compact
          icon={<Megaphone size={18} />}
          tone="gold"
        />
        <StatCard
          label={t('content.galleryTitle')}
          value={formatNumber(locale, albums.length)}
          hint={`${formatNumber(locale, totalMedia)} ${t('content.kpiMedia')}`}
          compact
          icon={<Images size={18} />}
          tone="sky"
        />
        <StatCard
          label={t('content.kpiDrafts')}
          value={formatNumber(locale, draftPages)}
          hint={t('content.sections.pages')}
          compact
          icon={<NotebookPen size={18} />}
          tone={draftPages > 0 ? 'amber' : 'slate'}
          alert={draftPages > 0}
        />
      </div>

      <ContentCms
        pages={pages}
        notices={notices}
        albums={albums}
        contact={safeContact}
        about={safeAbout}
        history={safeHistory}
        homeIntro={safeHomeIntro}
        hero={hero}
        lineage={lineage}
        leadership={leadership}
        historySection={historySection}
        sectionHeadings={sectionHeadings}
        contactSection={contactSection}
        galleryMedia={galleryMedia}
        institutions={institutions.map(({ institution }) => ({
          pk: institution.pk,
          slug: institution.slug,
          label: pickLocalized(institution.name, locale),
        }))}
        canManage={canManage}
        counts={{
          mahfils: mahfils.length,
          activities: activities.length,
          institutions: institutions.length,
        }}
      />
    </section>
  );
}
