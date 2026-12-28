'use client';

/**
 * Traditional CMS workspace for /admin/content: section rail + one
 * editor panel per section. Create/edit happens in slide-over drawers
 * (cms-drawer/cms-editors) with language tabs and rich-text bodies;
 * lists stay compact rows with preview/duplicate/edit/delete/publish
 * state at a glance. Notices + history reorder by drag (persisted);
 * gallery supports dropzone upload, album creation and per-media
 * consent/delete. Home/About/Contact save via a dirty-state bar.
 *
 * API mode writes go to the existing DRF endpoints (editor/super only,
 * enforced server-side); mock mode keeps edits in local state.
 */
import { useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  GripVertical,
  Heart,
  History as HistoryIcon,
  Home,
  Images,
  Landmark,
  LayoutGrid,
  Leaf,
  Mail,
  Megaphone,
  Pencil,
  Phone,
  Pin,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  Users,
} from 'lucide-react';
import { fdsToast } from '@/components/template/toast';
import { VerifyTagClient as VerifyTag } from '@/components/ui/verify-tag-client';
import { AppSelect } from '@/components/ui/app-select';
import { API_ENABLED, apiFetch, apiJson } from '@/lib/api';
import type { Locale } from '@/i18n/routing';
import { cn, pickLocalized, withLocale } from '@/lib/utils';
import { formatDate } from '@/lib/format';
import type {
  AboutContent,
  ContactInfo,
  ContactSectionContent,
  GalleryMediaContent,
  HeroContent,
  HeroStat,
  HistoryEntry,
  HistorySectionContent,
  LeadershipEntry,
  LineageContent,
  Notice,
  SectionHeadingsContent,
} from '@/features/content/types';
import { HERO_CTA_HREFS } from '@/features/content/types';
import type { Album } from '@/features/gallery/types';
import { GalleryUploadForm, GalleryMediaCopyForm } from './admin-forms';
import { AlbumCreateForm, HistoryEntryEditor, NoticeEditorForm, PageEditorForm } from './cms-editors';
import { LangTabs } from './cms-drawer';
import { MediaPickerModal } from './media-picker';
import { RichTextEditor } from './rich-text-editor';
import { StatusChip } from './admin-ui';
import type { AdminModule, ContentPageRow } from '../types';

type Section = 'overview' | 'pages' | 'notices' | 'gallery' | 'home' | 'history' | 'contact';

const SECTION_ICONS: Record<Section, typeof FileText> = {
  overview: LayoutGrid,
  pages: FileText,
  notices: Megaphone,
  gallery: Images,
  home: Home,
  history: HistoryIcon,
  contact: Phone,
};

/** Sidebar organization: everyday content first, home-site text second. */
const SECTION_GROUPS: Array<{ id: 'manage' | 'site'; sections: Section[] }> = [
  { id: 'manage', sections: ['overview', 'pages', 'notices', 'gallery', 'history'] },
  { id: 'site', sections: ['home', 'contact'] },
];
const FLAT_SECTIONS: Section[] = SECTION_GROUPS.flatMap((g) => g.sections);

async function attempt(path: string, body: unknown, method: 'PATCH' | 'POST' = 'PATCH'): Promise<boolean> {
  if (!API_ENABLED) return true;
  try {
    await apiJson(path, { method, body: JSON.stringify(body) });
    return true;
  } catch {
    return false;
  }
}

async function attemptDelete(path: string): Promise<boolean> {
  if (!API_ENABLED) return true;
  try {
    const res = await apiFetch(path, { method: 'DELETE' });
    return res.ok;
  } catch {
    return false;
  }
}

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

const bareSlug = (slug: string) => slug.replace(/^\//, '');

const TONE_BG: Record<string, string> = {
  emerald: 'linear-gradient(135deg,#0e4d3a,#1b7a5c)',
  deep: 'linear-gradient(135deg,#07271d,#0e4d3a)',
  sand: 'linear-gradient(135deg,#c9a86a,#e5cf9e)',
  accent: 'linear-gradient(135deg,#b8891f,#d4af37)',
  paper: 'linear-gradient(135deg,#e8e2d4,#f5efe0)',
};

export interface InstitutionOption {
  pk?: number;
  slug: string;
  label: string;
}

export function ContentCms({
  pages: initialPages,
  notices: initialNotices,
  albums: initialAlbums,
  contact,
  about,
  history: initialHistory,
  homeIntro,
  hero,
  lineage,
  leadership,
  historySection,
  sectionHeadings,
  contactSection,
  galleryMedia,
  institutions,
  canManage,
  counts,
}: {
  pages: ContentPageRow[];
  notices: Notice[];
  albums: Album[];
  contact: ContactInfo | null;
  about: AboutContent | null;
  history: HistoryEntry[];
  homeIntro: Record<Locale, string> | null;
  hero: HeroContent | null;
  lineage: LineageContent | null;
  /** Typed leadership rows (API ids included) for the নেতৃত্ব tab. */
  leadership: LeadershipEntry[];
  /** History-section heading doc (backend `history_section` setting). */
  historySection: HistorySectionContent | null;
  /** Consolidated section-headings doc (backend `section_headings`). */
  sectionHeadings: SectionHeadingsContent | null;
  /** Contact-section doc (backend `contact_section`). */
  contactSection: ContactSectionContent | null;
  /** Gallery books & audio doc (backend `gallery_media`). */
  galleryMedia: GalleryMediaContent | null;
  institutions: InstitutionOption[];
  canManage: Record<AdminModule, boolean>;
  counts: { mahfils: number; activities: number; institutions: number };
}) {
  const t = useTranslations('admin');
  const noticeT = useTranslations('noticesPage.categories');
  const galleryT = useTranslations('galleryPage.categories');
  const locale = useLocale() as Locale;

  const [section, setSection] = useState<Section>('overview');
  const [pages, setPages] = useState(initialPages);
  const [notices, setNotices] = useState(initialNotices);
  const [albums, setAlbums] = useState(initialAlbums);
  const [history, setHistory] = useState(initialHistory);

  const [pageEditor, setPageEditor] = useState<{ page: ContentPageRow | null } | null>(null);
  const [noticeEditor, setNoticeEditor] = useState<{ notice: Notice | null } | null>(null);
  const [historyEditor, setHistoryEditor] = useState<{ entry: HistoryEntry | null } | null>(null);
  const [albumCreateOpen, setAlbumCreateOpen] = useState(false);

  // Server refresh delivers fresh props; adopt as new local baseline.
  const [prevInitial, setPrevInitial] = useState({ initialPages, initialNotices, initialAlbums, initialHistory });
  if (
    prevInitial.initialPages !== initialPages ||
    prevInitial.initialNotices !== initialNotices ||
    prevInitial.initialAlbums !== initialAlbums ||
    prevInitial.initialHistory !== initialHistory
  ) {
    setPrevInitial({ initialPages, initialNotices, initialAlbums, initialHistory });
    setPages(initialPages);
    setNotices(initialNotices);
    setAlbums(initialAlbums);
    setHistory(initialHistory);
  }

  const draftPages = pages.filter((p) => p.status === 'draft').length;
  const totalMedia = albums.reduce((s, a) => s + a.media.length, 0);
  const consentAlbums = albums.filter((a) => a.media.some((m) => !m.guardianConsent)).length;
  const needsVerify = Boolean(contact?.phonesNeedVerification || contact?.officeHoursNeedVerification);

  const sectionCounts: Partial<Record<Section, number>> = {
    pages: pages.length,
    notices: notices.length,
    gallery: albums.length,
    history: history.length,
  };

  async function persistNoticeOrder(list: Notice[]) {
    if (!API_ENABLED) {
      fdsToast(t('actions.demoSubmitNote'), 'info');
      return;
    }
    const results = await Promise.allSettled(
      list.map((n, i) =>
        apiJson(`/api/v1/content/notices/${encodeURIComponent(n.slug)}/`, {
          method: 'PATCH',
          body: JSON.stringify({ sort_order: i }),
        }),
      ),
    );
    if (results.every((r) => r.status === 'fulfilled')) {
      fdsToast(t('content.orderSaved'), 'ok');
    } else {
      fdsToast(t('actions.requestFailed'), 'err');
    }
  }

  /** Reorder persists via per-row sort_order PATCHes on the typed
   *  rows — the old full-list composite write was invisible on DBs
   *  seeded with typed rows. */
  async function persistHistoryOrder(list: HistoryEntry[]) {
    if (!API_ENABLED) {
      fdsToast(t('actions.demoSubmitNote'), 'info');
      return;
    }
    // sort_order uses the row's position in the whole list (not its index
    // among pk-bearing rows) so mixed pk/blob lists stay ordered correctly.
    const rows: Array<{ pk: number; order: number }> = [];
    list.forEach((h, i) => {
      if (h.pk !== undefined) rows.push({ pk: h.pk, order: i });
    });
    if (rows.length === 0) return;
    const results = await Promise.allSettled(
      rows.map((h) =>
        apiJson(`/api/v1/content/history-entries/${h.pk}/`, {
          method: 'PATCH',
          body: JSON.stringify({ sort_order: h.order }),
        }),
      ),
    );
    if (results.every((r) => r.status === 'fulfilled')) {
      fdsToast(t('content.orderSaved'), 'ok');
    } else {
      fdsToast(t('actions.requestFailed'), 'err');
    }
  }

  async function deleteHistoryEntry(entry: HistoryEntry) {
    if (!API_ENABLED) {
      fdsToast(t('actions.demoSubmitNote'), 'info');
      return;
    }
    if (entry.pk === undefined) return;
    const ok = await attemptDelete(`/api/v1/content/history-entries/${entry.pk}/`);
    if (!ok) fdsToast(t('actions.requestFailed'), 'err');
  }

  function upsertPage(page: ContentPageRow) {
    setPages((list) => {
      const i = list.findIndex((p) => bareSlug(p.slug) === bareSlug(page.slug));
      if (i >= 0) return list.map((p, j) => (j === i ? page : p));
      return [page, ...list];
    });
  }

  function upsertNotice(notice: Notice) {
    setNotices((list) => {
      const i = list.findIndex((n) => n.slug === notice.slug);
      const next = i >= 0 ? list.map((n, j) => (j === i ? notice : n)) : [notice, ...list];
      return [...next].sort((a, b) => Number(b.pinned ?? false) - Number(a.pinned ?? false));
    });
  }

  function saveHistoryEntry(entry: HistoryEntry) {
    // The drawer editor writes its own typed row (adopting returned
    // pks); here we only keep the workspace list in sync.
    setHistory((list) => {
      const exists = list.some((h) => h.id === entry.id);
      return exists ? list.map((h) => (h.id === entry.id ? entry : h)) : [...list, entry];
    });
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[228px_1fr]">
      <nav
        aria-label={t('content.title')}
        className="sticky top-[76px] hidden overflow-hidden rounded-xl border border-[var(--adm-line)] bg-white shadow-[0_1px_2px_rgba(23,35,29,0.05)] lg:block"
      >
        {SECTION_GROUPS.map((group, gi) => (
          <div key={group.id} className={cn('pb-2', gi > 0 && 'border-t border-[var(--adm-line)] pt-1')}>
            <p className="px-4 pt-2.5 pb-1 text-[11.5px] font-bold text-[#74857c]">
              {t(`content.groups.${group.id}` as 'content.groups.manage')}
            </p>
            {group.sections.map((s) => {
              const Icon = SECTION_ICONS[s];
              const active = section === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSection(s)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex w-full items-center gap-2.5 px-4 py-2 text-left transition-colors',
                    active
                      ? 'border-l-4 border-l-[#d4af37] bg-[#eef6f1] text-[var(--adm-emerald)]'
                      : 'border-l-4 border-l-transparent text-[var(--adm-ink)] hover:bg-[#f4f8f6]',
                  )}
                >
                  <Icon size={17} className="flex-none" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold">
                      {t(`content.sections.${s}` as 'content.sections.pages')}
                    </span>
                    <span
                      className={cn(
                        'block truncate text-[11px] font-normal',
                        active ? 'text-[#5f7a6e]' : 'text-[#85958c]',
                      )}
                    >
                      {t(`content.sectionNotes.${s}` as 'content.sectionNotes.pages')}
                    </span>
                  </span>
                  {sectionCounts[s] !== undefined ? (
                    <span className="flex-none rounded-full bg-[#eef2f1] px-2 py-0.5 text-[11px] font-bold tabular-nums">
                      {sectionCounts[s]}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <nav aria-label={t('content.title')} className="pill-scroll -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:hidden">
        {FLAT_SECTIONS.map((s) => {
          const Icon = SECTION_ICONS[s];
          const active = section === s;
          return (
            <button
              key={s}
              type="button"
              onClick={() => setSection(s)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'inline-flex flex-none items-center gap-1.5 rounded-lg border px-3 py-2 text-[13px] font-semibold whitespace-nowrap',
                active
                  ? 'border-transparent bg-[var(--adm-emerald)] text-white'
                  : 'border-[var(--adm-line)] bg-white hover:border-[var(--adm-emerald)]',
              )}
            >
              <Icon size={15} aria-hidden="true" />
              {t(`content.sections.${s}` as 'content.sections.pages')}
            </button>
          );
        })}
      </nav>

      <div className="min-w-0">
        {section === 'overview' ? (
          <OverviewPanel
            go={setSection}
            canManage={canManage}
            sectionHeadings={sectionHeadings}
            counts={{ ...counts, pages: pages.length, notices: notices.length, media: totalMedia }}
            drafts={draftPages}
            consentAlbums={consentAlbums}
            needsVerify={needsVerify}
          />
        ) : null}

        {section === 'pages' ? (
          <PagesPanel
            pages={pages}
            setPages={setPages}
            locale={locale}
            onCreate={() => setPageEditor({ page: null })}
            onEdit={(page) => setPageEditor({ page })}
          />
        ) : null}

        {section === 'notices' ? (
          <NoticesPanel
            notices={notices}
            setNotices={setNotices}
            persistOrder={persistNoticeOrder}
            institutions={institutions}
            noticeT={noticeT}
            locale={locale}
            onCreate={() => setNoticeEditor({ notice: null })}
            onEdit={(notice) => setNoticeEditor({ notice })}
          />
        ) : null}

        {section === 'gallery' ? (
          <GalleryPanel
            albums={albums}
            setAlbums={setAlbums}
            locale={locale}
            galleryT={galleryT}
            media={galleryMedia}
            onCreateAlbum={() => setAlbumCreateOpen(true)}
          />
        ) : null}

        {section === 'home' ? (
          <HomeAboutPanel
            homeIntro={homeIntro}
            about={about}
            hero={hero}
            lineage={lineage}
            leadership={leadership}
          />
        ) : null}

        {section === 'history' ? (
          <HistoryPanel
            history={history}
            setHistory={setHistory}
            persistOrder={persistHistoryOrder}
            onDelete={deleteHistoryEntry}
            section={historySection}
            locale={locale}
            onCreate={() => setHistoryEditor({ entry: null })}
            onEdit={(entry) => setHistoryEditor({ entry })}
          />
        ) : null}

        {section === 'contact' ? (
          <ContactPanel contact={contact} section={contactSection} />
        ) : null}
      </div>

      {pageEditor ? (
        <PageEditorForm
          key={pageEditor.page ? `page-${pageEditor.page.id}` : 'page-new'}
          initial={pageEditor.page}
          onClose={() => setPageEditor(null)}
          onSaved={upsertPage}
        />
      ) : null}
      {noticeEditor ? (
        <NoticeEditorForm
          key={noticeEditor.notice ? `notice-${noticeEditor.notice.slug}` : 'notice-new'}
          initial={noticeEditor.notice}
          institutions={institutions}
          onClose={() => setNoticeEditor(null)}
          onSaved={upsertNotice}
        />
      ) : null}
      {historyEditor ? (
        <HistoryEntryEditor
          key={historyEditor.entry ? `hist-${historyEditor.entry.id}` : 'hist-new'}
          initial={historyEditor.entry}
          onClose={() => setHistoryEditor(null)}
          onSaved={saveHistoryEntry}
        />
      ) : null}
      {albumCreateOpen ? (
        <AlbumCreateForm onClose={() => setAlbumCreateOpen(false)} onSaved={() => undefined} />
      ) : null}
    </div>
  );
}

/* ------------------------------- Overview ------------------------------- */

/** Consolidated section-headings editor (institutions strip stats +
 *  activities/gallery/notices/tools headings) — one card on the CMS
 *  overview; immediate editor PATCH like the other copy forms. */
function SectionHeadingsEditor({ initial }: { initial: SectionHeadingsContent }) {
  const t = useTranslations('admin');
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [doc, setDoc] = useState<SectionHeadingsContent>(() => initial);
  const dirty = JSON.stringify(doc) !== JSON.stringify(initial);

  function patchPart<K extends keyof SectionHeadingsContent>(
    key: K,
    part: Partial<SectionHeadingsContent[K]>,
  ) {
    setDoc((d) => ({ ...d, [key]: { ...d[key], ...part } }));
  }

  async function save() {
    setBusy(true);
    const ok = await attempt('/api/v1/content/section-headings/', doc);
    setBusy(false);
    if (ok) {
      fdsToast(API_ENABLED ? t('actions.saved') : t('actions.demoSubmitNote'), API_ENABLED ? 'ok' : 'info');
      router.refresh();
    } else {
      fdsToast(t('actions.requestFailed'), 'err');
    }
  }

  return (
    <section className="overflow-hidden rounded-xl border border-[var(--adm-line)] bg-white shadow-[0_1px_2px_rgba(23,35,29,0.05)]">
      <div className="border-b border-[var(--adm-line)] px-4 py-3">
        <h2 className="text-[15px] font-semibold">{t('content.sectionHeadingsTitle')}</h2>
      </div>
      <div className="p-4 pt-3">
        <p className="muted mb-4 text-[12.5px] leading-5">{t('content.sectionHeadingsNote')}</p>
        <div className="space-y-4">
          <div className="space-y-3 rounded-lg border border-[var(--adm-line)] bg-[#fbfdfc] p-3">
            <p className="lbl !mb-0">{t('content.site.institutions')}</p>
            <PairInput
              label={t('content.headingLabel')}
              value={doc.institutions.heading}
              onChange={(v) => patchPart('institutions', { heading: v })}
            />
            <div>
              <p className="lbl">{t('content.stripStats')}</p>
              <StatRowsEditor
                label={t('content.stripStats')}
                addLabel={t('content.heroAddStat')}
                stats={doc.institutions.stripStats}
                onChange={(stripStats) => patchPart('institutions', { stripStats })}
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <PairInput
              label={t('content.site.activities')}
              value={doc.activities.heading}
              onChange={(v) => patchPart('activities', { heading: v })}
            />
            <PairInput
              label={t('content.site.gallery')}
              value={doc.gallery.heading}
              onChange={(v) => patchPart('gallery', { heading: v })}
            />
            <PairInput
              label={t('content.site.notices')}
              value={doc.notices.heading}
              onChange={(v) => patchPart('notices', { heading: v })}
            />
            <PairInput
              label={t('content.site.tools')}
              value={doc.tools.heading}
              onChange={(v) => patchPart('tools', { heading: v })}
            />
          </div>
        </div>
        <button
          type="button"
          className="btn-gold mt-4 !px-4 !py-2 !text-[13px]"
          disabled={!dirty || busy}
          onClick={() => void save()}
        >
          {t('content.saveChanges')}
        </button>
      </div>
    </section>
  );
}

function OverviewPanel({
  go,
  canManage,
  sectionHeadings,
  counts,
  drafts,
  consentAlbums,
  needsVerify,
}: {
  go: (s: Section) => void;
  canManage: Record<AdminModule, boolean>;
  sectionHeadings: SectionHeadingsContent | null;
  counts: { mahfils: number; activities: number; institutions: number; pages: number; notices: number; media: number };
  drafts: number;
  consentAlbums: number;
  needsVerify: boolean;
}) {
  const t = useTranslations('admin');
  const locale = useLocale() as Locale;
  const attention = [
    drafts > 0 ? t('content.draftsNote', { count: drafts }) : null,
    consentAlbums > 0 ? t('content.consentNote2', { count: consentAlbums }) : null,
    needsVerify ? t('content.verifyNote') : null,
  ].filter(Boolean) as string[];

  const items: Array<{
    key: string;
    icon: typeof Globe;
    publicPath?: string;
    section?: Section;
    adminPath?: string;
    module?: AdminModule;
    count?: number;
  }> = [
    { key: 'home', icon: Home, publicPath: '/', section: 'home' },
    { key: 'about', icon: BookOpen, publicPath: '/about', section: 'home' },
    { key: 'history', icon: HistoryIcon, publicPath: '/history', section: 'history' },
    { key: 'notices', icon: Megaphone, publicPath: '/notices', section: 'notices', count: counts.notices },
    { key: 'gallery', icon: Images, publicPath: '/gallery', section: 'gallery', count: counts.media },
    { key: 'contact', icon: Phone, publicPath: '/contact', section: 'contact' },
    { key: 'customPages', icon: FileText, section: 'pages', count: counts.pages },
    { key: 'mahfil', icon: CalendarDays, publicPath: '/mahfil', adminPath: '/admin/mahfil', module: 'mahfil', count: counts.mahfils },
    { key: 'activities', icon: Leaf, publicPath: '/activities', adminPath: '/admin/activities', module: 'activities', count: counts.activities },
    { key: 'safar', icon: Globe, publicPath: '/activities', adminPath: '/admin/safar', module: 'safar' },
    { key: 'institutions', icon: Landmark, publicPath: '/institutions', adminPath: '/admin/institutions', module: 'institutions', count: counts.institutions },
    { key: 'membership', icon: Users, publicPath: '/membership', adminPath: '/admin/members', module: 'members' },
    { key: 'donate', icon: Heart, publicPath: '/donate', adminPath: '/admin/donations', module: 'donations' },
    { key: 'accounts', icon: BookOpen, adminPath: '/admin/accounts', module: 'accounts' },
    { key: 'tools', icon: Clock, publicPath: '/tools', adminPath: '/admin/settings', module: 'settings' },
    { key: 'inbox', icon: Mail, adminPath: '/admin/inbox', module: 'inbox' },
    { key: 'messages', icon: Send, adminPath: '/admin/messages', module: 'messages' },
    { key: 'users', icon: Users, adminPath: '/admin/users', module: 'users' },
    { key: 'audit', icon: ShieldCheck, adminPath: '/admin/audit', module: 'audit' },
  ];

  return (
    <div className="space-y-4">
      <section className="overflow-hidden rounded-xl border border-[var(--adm-line)] bg-white shadow-[0_1px_2px_rgba(23,35,29,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--adm-line)] px-4 py-3">
          <h2 className="text-[15px] font-semibold">{t('content.overviewTitle')}</h2>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-gold !px-3 !py-1.5 !text-[12.5px]" onClick={() => go('pages')}>
              <Plus size={14} aria-hidden="true" className="mr-1 inline" />
              {t('content.newPage')}
            </button>
            <button type="button" className="btn-line !px-3 !py-1.5 !text-[12.5px]" onClick={() => go('notices')}>
              {t('content.newNotice')}
            </button>
            <button type="button" className="btn-line !px-3 !py-1.5 !text-[12.5px]" onClick={() => go('gallery')}>
              {t('content.uploadFiles')}
            </button>
          </div>
        </div>
        <p className="muted px-4 pt-3 text-[12.5px] leading-5">{t('content.overviewNote')}</p>
        <div className="grid gap-2.5 p-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {items.map((item) => {
            const Icon = item.icon;
            const manageAllowed = item.section ? true : item.module ? canManage[item.module] : false;
            return (
              <div
                key={item.key}
                className="flex items-center gap-2.5 rounded-lg border border-[var(--adm-line)] bg-[#fbfdfc] px-3 py-2.5 transition-colors hover:border-[var(--adm-emerald)]"
              >
                <span className="grid h-8 w-8 flex-none place-items-center rounded-md bg-[#e7f6ec] text-[var(--adm-emerald)]">
                  <Icon size={16} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="truncate text-[13px] font-bold">{t(`content.site.${item.key}` as 'content.site.home')}</p>
                  <p className="mt-0.5 flex items-center gap-2 truncate text-[11.5px]">
                    {item.publicPath ? (
                      <Link
                        href={withLocale(locale, item.publicPath)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-w-0 items-center gap-1 font-semibold text-[var(--adm-emerald)] hover:underline"
                      >
                        <span className="truncate">{withLocale(locale, item.publicPath)}</span>
                        <ExternalLink size={11} aria-hidden="true" className="flex-none" />
                      </Link>
                    ) : (
                      <span className="muted truncate">{t('content.internalNote')}</span>
                    )}
                  </p>
                  <p className="mt-0.5 truncate text-[11.5px]">
                    {item.section ? (
                      <button
                        type="button"
                        className="font-bold text-[var(--adm-emerald)] hover:underline"
                        onClick={() => go(item.section as Section)}
                      >
                        {t('content.manage')} · {t('content.thisCms')}
                      </button>
                    ) : manageAllowed && item.adminPath ? (
                      <Link href={withLocale(locale, item.adminPath)} className="font-bold text-[var(--adm-emerald)] hover:underline">
                        {t('content.manage')} · {t(`nav.${item.module}` as 'nav.dashboard')}
                      </Link>
                    ) : (
                      <span className="muted font-semibold">—</span>
                    )}
                  </p>
                </div>
                {item.count !== undefined ? (
                  <span className="flex-none rounded-full bg-[#eef2f1] px-1.5 py-0.5 text-[11px] font-bold tabular-nums">
                    {item.count}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border border-[var(--adm-line)] bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(23,35,29,0.05)]">
        <h3 className="text-[14px] font-bold">{t('content.needsAttention')}</h3>
        {attention.length > 0 ? (
          <ul className="mt-2 space-y-1.5">
            {attention.map((line) => (
              <li key={line} className="flex items-center gap-2 text-[13px]">
                <span className="chip cat-amber">!</span>
                {line}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 flex items-center gap-2 text-[13px] text-[#0f7a3d]">
            <ShieldCheck size={16} aria-hidden="true" /> {t('content.allGood')}
          </p>
        )}
      </section>

      {sectionHeadings ? <SectionHeadingsEditor initial={sectionHeadings} /> : null}
    </div>
  );
}

/* --------------------------------- Pages -------------------------------- */

function PagesPanel({
  pages,
  setPages,
  locale,
  onCreate,
  onEdit,
}: {
  pages: ContentPageRow[];
  setPages: React.Dispatch<React.SetStateAction<ContentPageRow[]>>;
  locale: Locale;
  onCreate: () => void;
  onEdit: (page: ContentPageRow) => void;
}) {
  const t = useTranslations('admin');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'published' | 'draft'>('all');

  const filtered = pages.filter((p) => {
    if (filter !== 'all' && p.status !== filter) return false;
    return `${pickLocalized(p.title, locale)} ${p.slug}`.toLowerCase().includes(query.trim().toLowerCase());
  });

  async function duplicate(page: ContentPageRow) {
    const slug = `${bareSlug(page.slug)}-copy`;
    const copy: ContentPageRow = {
      ...page,
      id: slug,
      slug: `/${slug}`,
      title: { bn: `${page.title.bn} ${t('content.copySuffix')}`, en: `${page.title.en} (copy)` },
      status: 'draft',
    };
    const prev = pages;
    setPages((list) => [copy, ...list]);
    const ok = await attempt('/api/v1/content/pages/', {
      slug,
      status: 'draft',
      title_bn: copy.title.bn,
      title_en: copy.title.en,
      body_bn: page.body?.bn ?? '',
      body_en: page.body?.en ?? '',
    }, 'POST');
    if (!ok) {
      setPages(prev);
      fdsToast(t('actions.requestFailed'), 'err');
    } else {
      fdsToast(
          API_ENABLED ? t('actions.saved') : t('actions.demoSubmitNote'),
          API_ENABLED ? 'ok' : 'info',
        );
    }
  }

  async function remove(page: ContentPageRow) {
    if (!window.confirm(t('content.deleteConfirm'))) return;
    const prev = pages;
    setPages((list) => list.filter((p) => p.id !== page.id));
    const ok = await attemptDelete(`/api/v1/content/pages/${encodeURIComponent(bareSlug(page.slug))}/`);
    if (!ok) {
      setPages(prev);
      fdsToast(t('actions.requestFailed'), 'err');
    } else {
      fdsToast(
          API_ENABLED ? t('actions.saved') : t('actions.demoSubmitNote'),
          API_ENABLED ? 'ok' : 'info',
        );
    }
  }

  return (
    <Panel title={t('content.pagesTitle')}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SearchField value={query} onChange={setQuery} />
        {(['all', 'published', 'draft'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={cn('btn-soft !px-3 !py-1.5 !text-[12.5px]', filter === f && '!border-[var(--adm-emerald)] !bg-[#e7f6ec]')}
          >
            {f === 'all' ? t('content.all') : t(f === 'published' ? 'status.published' : 'status.draft')}
          </button>
        ))}
        <button type="button" className="btn-gold ml-auto !px-3 !py-1.5 !text-[12.5px]" onClick={onCreate}>
          <Plus size={14} aria-hidden="true" className="mr-1 inline" />
          {t('content.newPage')}
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyNote text={pages.length === 0 ? t('content.emptyPages') : t('content.noResults')} />
      ) : (
        <ul className="space-y-2">
          {filtered.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-lg border border-[var(--adm-line)] bg-white px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-bold">
                  {pickLocalized(p.title, locale)}
                  {p.verify ? <VerifyTag locale={locale} /> : null}
                </p>
                <p className="muted truncate text-[11.5px]">
                  <span className="tabular-nums">{p.slug}</span>
                  {p.updatedAt ? ` · ${t('content.updatedAt')} ${formatDate(locale, new Date(p.updatedAt))}` : ''}
                </p>
              </div>
              <StatusChip
                label={t(p.status === 'published' ? 'status.published' : 'status.draft')}
                tone={p.status === 'published' ? 'ok' : 'warn'}
              />
              {p.status === 'published' ? (
                <Link
                  href={withLocale(locale, p.slug)}
                  target="_blank"
                  rel="noreferrer"
                  title={t('content.preview')}
                  aria-label={t('content.preview')}
                  className="icon-btn grid h-8 w-8 flex-none place-items-center"
                >
                  <ExternalLink size={15} />
                </Link>
              ) : null}
              <IconBtn label={t('content.duplicate')} onClick={() => void duplicate(p)}>
                <Copy size={15} />
              </IconBtn>
              <IconBtn label={t('content.edit')} onClick={() => onEdit(p)}>
                <Pencil size={15} />
              </IconBtn>
              <IconBtn label={t('content.delete')} danger onClick={() => void remove(p)}>
                <Trash2 size={15} />
              </IconBtn>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/* -------------------------------- Notices ------------------------------- */

function NoticesPanel({
  notices,
  setNotices,
  persistOrder,
  institutions,
  noticeT,
  locale,
  onCreate,
  onEdit,
}: {
  notices: Notice[];
  setNotices: React.Dispatch<React.SetStateAction<Notice[]>>;
  persistOrder: (list: Notice[]) => Promise<void>;
  institutions: InstitutionOption[];
  noticeT: (key: Notice['category']) => string;
  locale: Locale;
  onCreate: () => void;
  onEdit: (notice: Notice) => void;
}) {
  const t = useTranslations('admin');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | Notice['category']>('all');
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const visible = notices.filter((n) => {
    if (category !== 'all' && n.category !== category) return false;
    return `${pickLocalized(n.title, locale)} ${pickLocalized(n.body, locale)}`.toLowerCase().includes(query.trim().toLowerCase());
  });
  const filtering = query.trim() !== '' || category !== 'all';

  async function togglePin(notice: Notice) {
    const prev = notices;
    const next = notices.map((n) => (n.slug === notice.slug ? { ...n, pinned: !n.pinned } : n));
    setNotices([...next].sort((a, b) => Number(b.pinned ?? false) - Number(a.pinned ?? false)));
    const ok = await attempt(`/api/v1/content/notices/${encodeURIComponent(notice.slug)}/`, { pinned: !notice.pinned });
    if (!ok) {
      setNotices(prev);
      fdsToast(t('actions.requestFailed'), 'err');
    }
  }

  async function duplicate(notice: Notice) {
    const slug = `${notice.slug}-copy`;
    const copy: Notice = {
      ...notice,
      id: slug,
      slug,
      pinned: false,
      title: { bn: `${notice.title.bn} ${t('content.copySuffix')}`, en: `${notice.title.en} (copy)` },
    };
    const prev = notices;
    setNotices((list) => [copy, ...list]);
    const ok = await attempt('/api/v1/content/notices/', {
      slug,
      category: notice.category,
      pinned: false,
      title_bn: copy.title.bn,
      title_en: copy.title.en,
      body_bn: notice.body.bn,
      body_en: notice.body.en,
      date_label_bn: notice.dateLabel.bn,
      date_label_en: notice.dateLabel.en,
      date: notice.dateISO ?? null,
      institution: institutions.find((i) => i.slug === notice.institutionSlug)?.pk ?? null,
      attachments: notice.attachments ?? [],
    }, 'POST');
    if (!ok) {
      setNotices(prev);
      fdsToast(t('actions.requestFailed'), 'err');
    } else {
      fdsToast(
          API_ENABLED ? t('actions.saved') : t('actions.demoSubmitNote'),
          API_ENABLED ? 'ok' : 'info',
        );
    }
  }

  async function remove(notice: Notice) {
    if (!window.confirm(t('content.deleteConfirm'))) return;
    const prev = notices;
    setNotices((list) => list.filter((n) => n.slug !== notice.slug));
    const ok = await attemptDelete(`/api/v1/content/notices/${encodeURIComponent(notice.slug)}/`);
    if (!ok) {
      setNotices(prev);
      fdsToast(t('actions.requestFailed'), 'err');
    } else {
      fdsToast(
          API_ENABLED ? t('actions.saved') : t('actions.demoSubmitNote'),
          API_ENABLED ? 'ok' : 'info',
        );
    }
  }

  function moveNotice(idx: number, dir: -1 | 1) {
    const next = move(notices, idx, idx + dir);
    setNotices(next);
    void persistOrder(next);
  }

  return (
    <Panel title={t('content.noticesTitle')}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SearchField value={query} onChange={setQuery} />
        <AppSelect
          ariaLabel={t('content.colCategory')}
          className="!w-auto min-w-40"
          value={category}
          onChange={(v) => setCategory(v as typeof category)}
          options={[
            { value: 'all', label: t('content.all') },
            ...(['general', 'mahfil', 'madrasa', 'meeting'] as const).map((c) => ({
              value: c,
              label: noticeT(c),
            })),
          ]}
        />
        <button type="button" className="btn-gold ml-auto !px-3 !py-1.5 !text-[12.5px]" onClick={onCreate}>
          <Plus size={14} aria-hidden="true" className="mr-1 inline" />
          {t('content.newNotice')}
        </button>
      </div>
      <p className="muted mb-3 flex items-center gap-1.5 text-[12.5px]">
        <GripVertical size={14} aria-hidden="true" /> {t('content.dragHint')}
      </p>

      {visible.length === 0 ? (
        <EmptyNote text={notices.length === 0 ? t('content.emptyNotices') : t('content.noResults')} />
      ) : (
        <ul className="space-y-2">
          {visible.map((n) => {
            const idx = notices.findIndex((x) => x.slug === n.slug);
            return (
              <li
                key={n.slug}
                draggable={!filtering}
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragIdx === null || dragIdx === idx) return;
                  setNotices((list) => move(list, dragIdx, idx));
                  setDragIdx(idx);
                }}
                onDragEnd={() => {
                  setDragIdx(null);
                  void persistOrder(notices);
                }}
                className={cn(
                  'rounded-lg border border-[var(--adm-line)] bg-white px-3 py-2.5 transition-shadow',
                  dragIdx === idx && 'opacity-50 shadow-lg',
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="cursor-grab text-[#9db3a8]" aria-hidden="true">
                    <GripVertical size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-bold">
                      {pickLocalized(n.title, locale)}
                      {n.pinned ? <span className="chip cat-gold ml-2">{t('content.pinned')}</span> : null}
                    </p>
                    <p className="muted truncate text-[11.5px]">
                      {noticeT(n.category)} · {pickLocalized(n.dateLabel, locale)}
                      {n.institutionSlug ? ` · ${n.institutionSlug}` : ''}
                    </p>
                  </div>
                  <IconBtn label={t('content.moveUp')} onClick={() => moveNotice(idx, -1)} disabled={idx <= 0}>
                    <ChevronUp size={16} />
                  </IconBtn>
                  <IconBtn label={t('content.moveDown')} onClick={() => moveNotice(idx, 1)} disabled={idx >= notices.length - 1}>
                    <ChevronDown size={16} />
                  </IconBtn>
                  <IconBtn label={n.pinned ? t('content.unpin') : t('content.pin')} onClick={() => void togglePin(n)}>
                    <Pin size={15} fill={n.pinned ? 'currentColor' : 'none'} />
                  </IconBtn>
                  <Link
                    href={withLocale(locale, `/notices/${encodeURIComponent(n.slug)}`)}
                    target="_blank"
                    rel="noreferrer"
                    title={t('content.preview')}
                    aria-label={t('content.preview')}
                    className="icon-btn grid h-8 w-8 flex-none place-items-center"
                  >
                    <ExternalLink size={15} />
                  </Link>
                  <IconBtn label={t('content.duplicate')} onClick={() => void duplicate(n)}>
                    <Copy size={15} />
                  </IconBtn>
                  <IconBtn label={t('content.edit')} onClick={() => onEdit(n)}>
                    <Pencil size={15} />
                  </IconBtn>
                  <IconBtn label={t('content.delete')} danger onClick={() => void remove(n)}>
                    <Trash2 size={15} />
                  </IconBtn>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

/* -------------------------------- Gallery ------------------------------- */

function GalleryPanel({
  albums,
  setAlbums,
  locale,
  galleryT,
  media,
  onCreateAlbum,
}: {
  albums: Album[];
  setAlbums: React.Dispatch<React.SetStateAction<Album[]>>;
  locale: Locale;
  galleryT: (key: Album['category']) => string;
  /** Gallery books & audio doc (gallery_media setting). */
  media: GalleryMediaContent | null;
  onCreateAlbum: () => void;
}) {
  const t = useTranslations('admin');
  const [openAlbum, setOpenAlbum] = useState<string | null>(null);

  async function toggleConsent(albumId: string, mediaId: string, current: boolean) {
    const prev = albums;
    setAlbums((list) =>
      list.map((a) =>
        a.id !== albumId ? a : { ...a, media: a.media.map((m) => (m.id === mediaId ? { ...m, guardianConsent: !current } : m)) },
      ),
    );
    const ok = await attempt(`/api/v1/content/gallery-albums/${encodeURIComponent(albumId)}/media/${mediaId}/`, {
      guardian_consent: !current,
    });
    if (!ok) {
      setAlbums(prev);
      fdsToast(t('actions.requestFailed'), 'err');
    }
  }

  async function deleteMedia(albumId: string, mediaId: string) {
    if (!window.confirm(t('content.deleteMediaConfirm'))) return;
    const prev = albums;
    setAlbums((list) =>
      list.map((a) => (a.id !== albumId ? a : { ...a, media: a.media.filter((m) => m.id !== mediaId) })),
    );
    const ok = await attemptDelete(`/api/v1/content/gallery-albums/${encodeURIComponent(albumId)}/media/${mediaId}/`);
    if (!ok) {
      setAlbums(prev);
      fdsToast(t('actions.requestFailed'), 'err');
    } else {
      fdsToast(
          API_ENABLED ? t('actions.saved') : t('actions.demoSubmitNote'),
          API_ENABLED ? 'ok' : 'info',
        );
    }
  }

  const activeAlbum = albums.find((a) => a.id === openAlbum) ?? null;

  return (
    <Panel title={t('content.galleryTitle')}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="flex max-w-xl items-start gap-2 rounded-lg bg-[#fdf6dd] px-3 py-2 text-[12px] leading-5 text-[#7a5c14]">
          <ShieldCheck size={15} aria-hidden="true" className="mt-0.5 flex-none" />
          {t('content.consentNote')}
        </p>
        <button type="button" className="btn-gold !px-3 !py-1.5 !text-[12.5px]" onClick={onCreateAlbum}>
          <Plus size={14} aria-hidden="true" className="mr-1 inline" />
          {t('content.createAlbum')}
        </button>
      </div>
      {media ? <GalleryMediaCopyForm initial={media} /> : null}
      <GalleryUploadForm
        albums={albums.map((a) => ({ albumId: a.id, label: pickLocalized(a.title, locale) }))}
      />
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {albums.map((a) => {
          const cover = a.media.find((m) => m.kind === 'image' && m.fileUrl) ?? a.media[0];
          const consentCount = a.media.filter((m) => m.guardianConsent).length;
          const isOpen = openAlbum === a.id;
          return (
            <article key={a.id} className="overflow-hidden rounded-lg border border-[var(--adm-line)] bg-white">
              {cover?.fileUrl && cover.kind === 'image' ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cover.fileUrl} alt="" className="h-24 w-full object-cover" loading="lazy" />
              ) : (
                <div className="grid h-24 place-items-center" style={{ background: TONE_BG[cover?.tone ?? 'emerald'] }}>
                  <Images size={26} color="#ffffffcc" aria-hidden="true" />
                </div>
              )}
              <div className="p-3">
                <h3 className="truncate text-[13px] font-bold">{pickLocalized(a.title, locale)}</h3>
                <p className="muted mt-0.5 truncate text-[11.5px]">
                  {galleryT(a.category)} · <span className="tabular-nums">{a.year}</span> · {a.media.length} {t('content.colMedia')}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <StatusChip
                    label={consentCount > 0 ? `${t('status.consentYes')} (${consentCount})` : '—'}
                    tone={consentCount > 0 ? 'ok' : 'neutral'}
                  />
                  <button
                    type="button"
                    className="btn-soft !px-2.5 !py-1 !text-[11.5px]"
                    aria-expanded={isOpen}
                    onClick={() => setOpenAlbum(isOpen ? null : a.id)}
                  >
                    {isOpen ? '×' : t('content.manage')}
                  </button>
                  <Link
                    href={withLocale(locale, `/gallery/${encodeURIComponent(a.id)}`)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[var(--adm-emerald)] hover:underline"
                  >
                    {t('content.viewSite')}
                    <ExternalLink size={11} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {albums.length === 0 ? <EmptyNote text={t('content.emptyAlbums')} /> : null}

      {activeAlbum ? (
        <section className="mt-4 rounded-xl border border-[var(--adm-line)] bg-[#fbfdfc] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[14px] font-bold">{pickLocalized(activeAlbum.title, locale)}</h3>
            <span className="muted text-[12px]">{t('content.mediaConsent')}</span>
          </div>
          {activeAlbum.media.length === 0 ? (
            <EmptyNote text={t('content.noResults')} />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {activeAlbum.media.map((m) => (
                <figure key={m.id} className="overflow-hidden rounded-lg border border-[var(--adm-line)] bg-white">
                  {m.fileUrl && m.kind === 'image' ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.fileUrl} alt="" className="h-24 w-full object-cover" loading="lazy" />
                  ) : (
                    <div className="grid h-24 place-items-center" style={{ background: TONE_BG[m.tone] }}>
                      <Images size={22} color="#ffffffcc" aria-hidden="true" />
                    </div>
                  )}
                  <figcaption className="space-y-1.5 p-2">
                    <p className="truncate text-[11px] font-semibold" title={pickLocalized(m.label, locale)}>
                      {pickLocalized(m.label, locale)}
                    </p>
                    <div className="flex items-center justify-between gap-1">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold">
                        <input
                          type="checkbox"
                          className="h-3.5 w-3.5"
                          checked={m.guardianConsent}
                          onChange={() => void toggleConsent(activeAlbum.id, m.id, m.guardianConsent)}
                        />
                        {t('status.consentYes')}
                      </label>
                      <IconBtn label={t('content.delete')} danger onClick={() => void deleteMedia(activeAlbum.id, m.id)}>
                        <Trash2 size={13} />
                      </IconBtn>
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </section>
      ) : null}
    </Panel>
  );
}

/* ------------------------------ Home & About ----------------------------- */

function BilingualListEditor({
  label,
  items,
  setItems,
  multiline = false,
}: {
  label: string;
  items: Array<Record<Locale, string>>;
  setItems: (items: Array<Record<Locale, string>>) => void;
  multiline?: boolean;
}) {
  const t = useTranslations('admin');
  // Long lists start with only the first row open; rows collapse to a
  // one-line preview so the form stays scannable.
  const [closed, setClosed] = useState<Set<number>>(() =>
    items.length > 3 ? new Set(items.map((_, i) => i).slice(1)) : new Set(),
  );

  function toggle(i: number) {
    setClosed((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  return (
    <div>
      <p className="lbl">{label}</p>
      <div className="space-y-2">
        {items.map((item, i) => {
          const isOpen = !closed.has(i);
          const preview = (item.bn || item.en || '').trim().replace(/\s+/g, ' ');
          return (
            <div key={i} className="rounded-lg border border-[var(--adm-line)] bg-[#fbfdfc] p-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggle(i)}
                  aria-expanded={isOpen}
                  aria-label={label}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <ChevronDown
                    size={15}
                    aria-hidden="true"
                    className={cn('flex-none transition-transform', !isOpen && '-rotate-90')}
                  />
                  <span className="muted flex-none text-[11px] font-bold tabular-nums">#{i + 1}</span>
                  <span className="truncate text-[12.5px]">{isOpen ? label : preview || '—'}</span>
                </button>
                <IconBtn label={t('content.removeItem')} danger onClick={() => setItems(items.filter((_, j) => j !== i))}>
                  <Trash2 size={15} />
                </IconBtn>
              </div>
              {isOpen ? (
                <div className="mt-2 flex items-start gap-2">
                  {multiline ? (
                    <>
                      <textarea
                        className="inp flex-1"
                        rows={2}
                        aria-label={`${label} (বাংলা)`}
                        value={item.bn}
                        onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, bn: e.target.value } : x)))}
                      />
                      <textarea
                        className="inp flex-1"
                        rows={2}
                        dir="ltr"
                        aria-label={`${label} (English)`}
                        value={item.en}
                        onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, en: e.target.value } : x)))}
                      />
                    </>
                  ) : (
                    <>
                      <input
                        className="inp flex-1"
                        aria-label={`${label} (বাংলা)`}
                        value={item.bn}
                        onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, bn: e.target.value } : x)))}
                      />
                      <input
                        className="inp flex-1"
                        dir="ltr"
                        aria-label={`${label} (English)`}
                        value={item.en}
                        onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, en: e.target.value } : x)))}
                      />
                    </>
                  )}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      <button
        type="button"
        className="btn-soft mt-2 !px-3 !py-1.5 !text-[12.5px]"
        onClick={() => setItems([...items, { bn: '', en: '' }])}
      >
        <Plus size={14} aria-hidden="true" className="mr-1 inline" />
        {t('content.addEntry')}
      </button>
    </div>
  );
}

function emptyPair(): Record<Locale, string> {
  return { bn: '', en: '' };
}

function emptyHero(): HeroContent {
  return {
    badges: {},
    title: emptyPair(),
    titleAccent: emptyPair(),
    subtitle: emptyPair(),
    ctas: [],
    stats: [],
    routine: { title: emptyPair(), note: emptyPair(), items: [] },
    quotes: [],
  };
}

function PairInput({
  label,
  value,
  onChange,
  multiline = false,
  rows = 2,
}: {
  label: string;
  value: Record<Locale, string>;
  onChange: (v: Record<Locale, string>) => void;
  multiline?: boolean;
  rows?: number;
}) {
  const cls = 'inp w-full';
  return (
    <div>
      <p className="lbl">{label}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {multiline ? (
          <textarea
            className={cls}
            rows={rows}
            aria-label={`${label} (বাংলা)`}
            value={value.bn}
            onChange={(e) => onChange({ ...value, bn: e.target.value })}
          />
        ) : (
          <input
            className={cls}
            aria-label={`${label} (বাংলা)`}
            value={value.bn}
            onChange={(e) => onChange({ ...value, bn: e.target.value })}
          />
        )}
        {multiline ? (
          <textarea
            className={cls}
            rows={rows}
            dir="ltr"
            aria-label={`${label} (English)`}
            value={value.en}
            onChange={(e) => onChange({ ...value, en: e.target.value })}
          />
        ) : (
          <input
            className={cls}
            dir="ltr"
            aria-label={`${label} (English)`}
            value={value.en}
            onChange={(e) => onChange({ ...value, en: e.target.value })}
          />
        )}
      </div>
    </div>
  );
}

/** Collapsible hero form section — same shape as FormSection in
 *  cms-editors, plus an item count and a gold dot when the section
 *  holds unsaved edits. */
function HeroSection({
  label,
  count,
  dirty,
  open,
  onToggle,
  children,
}: {
  label: string;
  count?: number;
  dirty?: boolean;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-[var(--adm-line)] bg-white">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-[13px] font-bold"
      >
        <ChevronDown
          size={15}
          aria-hidden="true"
          className={cn('flex-none text-[#51645a] transition-transform', !open && '-rotate-90')}
        />
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {dirty ? <span aria-hidden="true" className="h-1.5 w-1.5 flex-none rounded-full bg-[#d4af37]" /> : null}
        {count !== undefined ? (
          <span className="flex-none rounded-full bg-[#eef2f1] px-2 py-0.5 text-[11px] font-bold tabular-nums">
            {count}
          </span>
        ) : null}
      </button>
      {open ? <div className="space-y-4 border-t border-[var(--adm-line)] p-3">{children}</div> : null}
    </section>
  );
}

/** One repeatable hero row (CTA/stat/routine/quote) collapsed to a
 *  single preview line — same behaviour as BilingualListEditor rows. */
function CollapsibleItemRow({
  label,
  index,
  preview,
  open,
  onToggle,
  onRemove,
  removeLabel,
  children,
}: {
  label: string;
  index: number;
  preview: ReactNode;
  open: boolean;
  onToggle: () => void;
  onRemove: () => void;
  removeLabel: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-[var(--adm-line)] bg-[#fbfdfc] p-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-label={label}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <ChevronDown
            size={15}
            aria-hidden="true"
            className={cn('flex-none transition-transform', !open && '-rotate-90')}
          />
          <span className="muted flex-none text-[11px] font-bold tabular-nums">#{index + 1}</span>
          <span className="flex min-w-0 flex-1 items-center gap-2 text-[12.5px]">{preview}</span>
        </button>
        <IconBtn label={removeLabel} danger onClick={onRemove}>
          <Trash2 size={15} />
        </IconBtn>
      </div>
      {open ? <div className="mt-2 space-y-2">{children}</div> : null}
    </div>
  );
}

/** Lists longer than 3 start with only the first row open (BilingualListEditor heuristic). */
function defaultClosedRows(length: number): Set<number> {
  return length > 3 ? new Set(Array.from({ length: length - 1 }, (_, i) => i + 1)) : new Set();
}

function toggleRow(setClosed: React.Dispatch<React.SetStateAction<Set<number>>>, i: number) {
  setClosed((prev) => {
    const next = new Set(prev);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    return next;
  });
}

/** Stat rows shared by the hero and lineage editors (identical shape:
 *  value + optional suffix + bilingual label). */
function StatRowsEditor({
  label,
  addLabel,
  stats,
  onChange,
}: {
  label: string;
  addLabel: string;
  stats: HeroStat[];
  onChange: (stats: HeroStat[]) => void;
}) {
  const t = useTranslations('admin');
  const [closed, setClosed] = useState<Set<number>>(() => defaultClosedRows(stats.length));
  return (
    <>
      <div className="space-y-2">
        {stats.map((stat, i) => (
          <CollapsibleItemRow
            key={i}
            label={label}
            index={i}
            open={!closed.has(i)}
            onToggle={() => toggleRow(setClosed, i)}
            onRemove={() => onChange(stats.filter((_, j) => j !== i))}
            removeLabel={t('content.removeItem')}
            preview={
              <>
                <span className="flex-none font-bold tabular-nums">
                  {stat.value}
                  {stat.suffix ?? ''}
                </span>
                <span className="truncate font-semibold">
                  {(stat.label.bn || stat.label.en).trim() || '—'}
                </span>
              </>
            }
          >
            <div className="grid items-center gap-2 sm:grid-cols-[130px_90px_1fr_1fr]">
              <input
                className="inp"
                type="number"
                dir="ltr"
                aria-label={t('content.heroStatValue')}
                placeholder={t('content.heroStatValue')}
                value={stat.value}
                onChange={(e) =>
                  onChange(stats.map((s, j) => (j === i ? { ...s, value: Number(e.target.value) } : s)))
                }
              />
              <input
                className="inp"
                dir="ltr"
                aria-label={t('content.heroStatSuffix')}
                placeholder={t('content.heroStatSuffix')}
                value={stat.suffix ?? ''}
                onChange={(e) =>
                  onChange(stats.map((s, j) => (j === i ? { ...s, suffix: e.target.value } : s)))
                }
              />
              <input
                className="inp"
                aria-label={`${label} (বাংলা)`}
                value={stat.label.bn}
                onChange={(e) =>
                  onChange(
                    stats.map((s, j) => (j === i ? { ...s, label: { ...s.label, bn: e.target.value } } : s)),
                  )
                }
              />
              <input
                className="inp"
                dir="ltr"
                aria-label={`${label} (English)`}
                value={stat.label.en}
                onChange={(e) =>
                  onChange(
                    stats.map((s, j) => (j === i ? { ...s, label: { ...s.label, en: e.target.value } } : s)),
                  )
                }
              />
            </div>
          </CollapsibleItemRow>
        ))}
      </div>
      <button
        type="button"
        className="btn-soft mt-2 !px-3 !py-1.5 !text-[12.5px]"
        onClick={() => onChange([...stats, { value: 0, suffix: '', label: emptyPair() }])}
      >
        <Plus size={14} aria-hidden="true" className="mr-1 inline" />
        {addLabel}
      </button>
    </>
  );
}

function HeroFields({
  hero,
  setHero,
  initial,
}: {
  hero: HeroContent;
  setHero: React.Dispatch<React.SetStateAction<HeroContent>>;
  /** Server baseline — drives the per-section dirty dots. */
  initial: HeroContent | null;
}) {
  const t = useTranslations('admin');
  const patch = (p: Partial<HeroContent>) =>
    setHero((h) => ({ ...h, ...p }));
  const addBtnCls = 'btn-soft mt-2 !px-3 !py-1.5 !text-[12.5px]';

  // Sections start collapsed (headline first); repeatable rows collapse
  // the way BilingualListEditor rows do, so the form stays scannable.
  const [openSections, setOpenSections] = useState<Set<string>>(() => new Set(['headline']));
  const [closedCtas, setClosedCtas] = useState<Set<number>>(() => defaultClosedRows(hero.ctas.length));
  const [closedRoutine, setClosedRoutine] = useState<Set<number>>(() =>
    defaultClosedRows(hero.routine.items.length),
  );
  const [closedQuotes, setClosedQuotes] = useState<Set<number>>(() => defaultClosedRows(hero.quotes.length));

  function toggleSection(id: string) {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // Gold dot marks sections with unsaved edits (same signal as the tab dots).
  const base = initial ?? emptyHero();
  const dirtyHeadline =
    JSON.stringify({ badges: hero.badges, title: hero.title, titleAccent: hero.titleAccent, subtitle: hero.subtitle }) !==
    JSON.stringify({ badges: base.badges, title: base.title, titleAccent: base.titleAccent, subtitle: base.subtitle });
  const dirtyCtas = JSON.stringify(hero.ctas) !== JSON.stringify(base.ctas);
  const dirtyStats = JSON.stringify(hero.stats) !== JSON.stringify(base.stats);
  const dirtyRoutine = JSON.stringify(hero.routine) !== JSON.stringify(base.routine);
  const dirtyQuotes = JSON.stringify(hero.quotes) !== JSON.stringify(base.quotes);

  return (
    <Panel title={t('content.heroTitle')}>
      <p className="muted mb-4 text-[12.5px] leading-5">{t('content.heroNote')}</p>
      <div className="space-y-3">
        <HeroSection
          label={t('content.heroSecHeadline')}
          dirty={dirtyHeadline}
          open={openSections.has('headline')}
          onToggle={() => toggleSection('headline')}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <PairInput
              label={t('content.heroLocationBadge')}
              value={hero.badges.location ?? emptyPair()}
              onChange={(v) => patch({ badges: { ...hero.badges, location: v } })}
            />
            <PairInput
              label={t('content.heroEstablishedBadge')}
              value={hero.badges.established ?? emptyPair()}
              onChange={(v) => patch({ badges: { ...hero.badges, established: v } })}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <PairInput
              label={t('content.heroTitleMain')}
              value={hero.title}
              onChange={(v) => patch({ title: v })}
            />
            <PairInput
              label={t('content.heroTitleAccent')}
              value={hero.titleAccent}
              onChange={(v) => patch({ titleAccent: v })}
            />
          </div>
          <PairInput
            label={t('content.heroSubtitle')}
            value={hero.subtitle}
            multiline
            rows={3}
            onChange={(v) => patch({ subtitle: v })}
          />
        </HeroSection>

        <HeroSection
          label={t('content.heroCtas')}
          count={hero.ctas.length}
          dirty={dirtyCtas}
          open={openSections.has('ctas')}
          onToggle={() => toggleSection('ctas')}
        >
          <div className="space-y-2">
            {hero.ctas.map((cta, i) => (
              <CollapsibleItemRow
                key={i}
                label={t('content.heroCtas')}
                index={i}
                open={!closedCtas.has(i)}
                onToggle={() => toggleRow(setClosedCtas, i)}
                onRemove={() =>
                  setHero((h) => ({ ...h, ctas: h.ctas.filter((_, j) => j !== i) }))
                }
                removeLabel={t('content.removeItem')}
                preview={
                  <>
                    <span className="truncate font-semibold">
                      {(cta.label.bn || cta.label.en).trim() || '—'}
                    </span>
                    <span className="muted flex-none text-[11px] tabular-nums">{cta.href}</span>
                    {cta.primary ? (
                      <span className="chip cat-gold flex-none">{t('content.heroPrimary')}</span>
                    ) : null}
                  </>
                }
              >
                <div className="grid items-center gap-2 sm:grid-cols-[1fr_1fr_180px]">
                  <input
                    className="inp"
                    aria-label={`${t('content.heroCtas')} (বাংলা)`}
                    value={cta.label.bn}
                    onChange={(e) =>
                      setHero((h) => ({
                        ...h,
                        ctas: h.ctas.map((c, j) =>
                          j === i ? { ...c, label: { ...c.label, bn: e.target.value } } : c,
                        ),
                      }))
                    }
                  />
                  <input
                    className="inp"
                    dir="ltr"
                    aria-label={`${t('content.heroCtas')} (English)`}
                    value={cta.label.en}
                    onChange={(e) =>
                      setHero((h) => ({
                        ...h,
                        ctas: h.ctas.map((c, j) =>
                          j === i ? { ...c, label: { ...c.label, en: e.target.value } } : c,
                        ),
                      }))
                    }
                  />
                  <AppSelect
                    value={cta.href}
                    ariaLabel={t('content.heroCtaHref')}
                    options={HERO_CTA_HREFS.map((href) => ({ value: href, label: href }))}
                    onChange={(href) =>
                      setHero((h) => ({
                        ...h,
                        ctas: h.ctas.map((c, j) => (j === i ? { ...c, href } : c)),
                      }))
                    }
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={Boolean(cta.primary)}
                    onChange={(e) =>
                      setHero((h) => ({
                        ...h,
                        ctas: h.ctas.map((c, j) =>
                          j === i ? { ...c, primary: e.target.checked } : c,
                        ),
                      }))
                    }
                  />
                  {t('content.heroPrimary')}
                </label>
              </CollapsibleItemRow>
            ))}
          </div>
          <button
            type="button"
            className={addBtnCls}
            onClick={() =>
              setHero((h) => ({
                ...h,
                ctas: [...h.ctas, { label: emptyPair(), href: '/donate' }],
              }))
            }
          >
            <Plus size={14} aria-hidden="true" className="mr-1 inline" />
            {t('content.heroAddCta')}
          </button>
        </HeroSection>

        <HeroSection
          label={t('content.heroStats')}
          count={hero.stats.length}
          dirty={dirtyStats}
          open={openSections.has('stats')}
          onToggle={() => toggleSection('stats')}
        >
          <StatRowsEditor
            label={t('content.heroStats')}
            addLabel={t('content.heroAddStat')}
            stats={hero.stats}
            onChange={(stats) => patch({ stats })}
          />
        </HeroSection>

        <HeroSection
          label={t('content.heroRoutine')}
          count={hero.routine.items.length}
          dirty={dirtyRoutine}
          open={openSections.has('routine')}
          onToggle={() => toggleSection('routine')}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <PairInput
              label={t('content.heroRoutineTitle')}
              value={hero.routine.title}
              onChange={(v) =>
                setHero((h) => ({ ...h, routine: { ...h.routine, title: v } }))
              }
            />
            <PairInput
              label={t('content.heroRoutineNote')}
              value={hero.routine.note}
              onChange={(v) =>
                setHero((h) => ({ ...h, routine: { ...h.routine, note: v } }))
              }
            />
          </div>
          <div className="space-y-2">
            {hero.routine.items.map((item, i) => (
              <CollapsibleItemRow
                key={i}
                label={t('content.heroRoutine')}
                index={i}
                open={!closedRoutine.has(i)}
                onToggle={() => toggleRow(setClosedRoutine, i)}
                onRemove={() =>
                  setHero((h) => ({
                    ...h,
                    routine: {
                      ...h.routine,
                      items: h.routine.items.filter((_, j) => j !== i),
                    },
                  }))
                }
                removeLabel={t('content.removeItem')}
                preview={
                  <>
                    <span className="muted flex-none text-[11.5px] font-bold tabular-nums">{item.time}</span>
                    <span className="truncate font-semibold">
                      {(item.name.bn || item.name.en).trim() || '—'}
                    </span>
                  </>
                }
              >
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    className="inp !w-36"
                    type="time"
                    dir="ltr"
                    aria-label={t('content.heroRoutineTime')}
                    value={item.time}
                    onChange={(e) =>
                      setHero((h) => ({
                        ...h,
                        routine: {
                          ...h.routine,
                          items: h.routine.items.map((it, j) =>
                            j === i ? { ...it, time: e.target.value } : it,
                          ),
                        },
                      }))
                    }
                  />
                  <span className="muted text-[11px]">{t('content.heroRoutineTime')}</span>
                </div>
                <PairInput
                  label={t('content.heroName')}
                  value={item.name}
                  onChange={(v) =>
                    setHero((h) => ({
                      ...h,
                      routine: {
                        ...h.routine,
                        items: h.routine.items.map((it, j) =>
                          j === i ? { ...it, name: v } : it,
                        ),
                      },
                    }))
                  }
                />
                <PairInput
                  label={t('content.heroDesc')}
                  value={item.desc}
                  onChange={(v) =>
                    setHero((h) => ({
                      ...h,
                      routine: {
                        ...h.routine,
                        items: h.routine.items.map((it, j) =>
                          j === i ? { ...it, desc: v } : it,
                        ),
                      },
                    }))
                  }
                />
                <PairInput
                  label={t('content.heroRoutineTimeLabel')}
                  value={item.timeLabel ?? emptyPair()}
                  onChange={(v) =>
                    setHero((h) => ({
                      ...h,
                      routine: {
                        ...h.routine,
                        items: h.routine.items.map((it, j) =>
                          j === i ? { ...it, timeLabel: v } : it,
                        ),
                      },
                    }))
                  }
                />
              </CollapsibleItemRow>
            ))}
          </div>
          <button
            type="button"
            className={addBtnCls}
            onClick={() =>
              setHero((h) => ({
                ...h,
                routine: {
                  ...h.routine,
                  items: [
                    ...h.routine.items,
                    { time: '05:00', name: emptyPair(), desc: emptyPair() },
                  ],
                },
              }))
            }
          >
            <Plus size={14} aria-hidden="true" className="mr-1 inline" />
            {t('content.heroAddRoutine')}
          </button>
        </HeroSection>

        <HeroSection
          label={t('content.heroQuotes')}
          count={hero.quotes.length}
          dirty={dirtyQuotes}
          open={openSections.has('quotes')}
          onToggle={() => toggleSection('quotes')}
        >
          <div className="space-y-2">
            {hero.quotes.map((quote, i) => (
              <CollapsibleItemRow
                key={i}
                label={t('content.heroQuotes')}
                index={i}
                open={!closedQuotes.has(i)}
                onToggle={() => toggleRow(setClosedQuotes, i)}
                onRemove={() =>
                  setHero((h) => ({ ...h, quotes: h.quotes.filter((_, j) => j !== i) }))
                }
                removeLabel={t('content.removeItem')}
                preview={
                  <span className="truncate">
                    {(quote.text.bn || quote.text.en).trim().replace(/\s+/g, ' ') || '—'}
                  </span>
                }
              >
                <PairInput
                  label={t('content.heroQuoteText')}
                  value={quote.text}
                  multiline
                  onChange={(v) =>
                    setHero((h) => ({
                      ...h,
                      quotes: h.quotes.map((q, j) => (j === i ? { ...q, text: v } : q)),
                    }))
                  }
                />
                <PairInput
                  label={t('content.heroQuoteAuthor')}
                  value={quote.author}
                  onChange={(v) =>
                    setHero((h) => ({
                      ...h,
                      quotes: h.quotes.map((q, j) => (j === i ? { ...q, author: v } : q)),
                    }))
                  }
                />
              </CollapsibleItemRow>
            ))}
          </div>
          <button
            type="button"
            className={addBtnCls}
            onClick={() =>
              setHero((h) => ({
                ...h,
                quotes: [...h.quotes, { text: emptyPair(), author: emptyPair() }],
              }))
            }
          >
            <Plus size={14} aria-hidden="true" className="mr-1 inline" />
            {t('content.heroAddQuote')}
          </button>
        </HeroSection>
      </div>
    </Panel>
  );
}

function emptyLineage(): LineageContent {
  return {
    heading: emptyPair(),
    calligraphy: '',
    intro: emptyPair(),
    stats: [],
    shajrah: {
      button: emptyPair(),
      title: emptyPair(),
      subtitle: emptyPair(),
      chain: [],
      footnote: emptyPair(),
    },
  };
}

/** Lineage ("সিলসিলা ও মাশায়েখ") section editor — same accordion
 *  shape as the hero editor. */
function LineageFields({
  lineage,
  setLineage,
  initial,
}: {
  lineage: LineageContent;
  setLineage: React.Dispatch<React.SetStateAction<LineageContent>>;
  /** Server baseline — drives the per-section dirty dots. */
  initial: LineageContent | null;
}) {
  const t = useTranslations('admin');
  const patch = (p: Partial<LineageContent>) =>
    setLineage((d) => ({ ...d, ...p }));
  const [openSections, setOpenSections] = useState<Set<string>>(() => new Set(['headline']));
  const [closedChain, setClosedChain] = useState<Set<number>>(() =>
    defaultClosedRows(lineage.shajrah.chain.length),
  );

  function toggleSection(id: string) {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // Gold dot marks sections with unsaved edits (same signal as tab dots).
  const base = initial ?? emptyLineage();
  const dirtyHeadline =
    JSON.stringify({ heading: lineage.heading, calligraphy: lineage.calligraphy, intro: lineage.intro }) !==
    JSON.stringify({ heading: base.heading, calligraphy: base.calligraphy, intro: base.intro });
  const dirtyStats = JSON.stringify(lineage.stats) !== JSON.stringify(base.stats);
  const dirtyShajrah = JSON.stringify(lineage.shajrah) !== JSON.stringify(base.shajrah);

  return (
    <Panel title={t('content.lineageTitle')}>
      <p className="muted mb-4 text-[12.5px] leading-5">{t('content.lineageNote')}</p>
      <div className="space-y-3">
        <HeroSection
          label={t('content.lineageSecHeadline')}
          dirty={dirtyHeadline}
          open={openSections.has('headline')}
          onToggle={() => toggleSection('headline')}
        >
          <PairInput
            label={t('content.lineageHeading')}
            value={lineage.heading}
            onChange={(v) => patch({ heading: v })}
          />
          <div>
            <p className="lbl">{t('content.lineageCalligraphy')}</p>
            <input
              className="inp w-full"
              dir="rtl"
              aria-label={t('content.lineageCalligraphy')}
              value={lineage.calligraphy}
              onChange={(e) => patch({ calligraphy: e.target.value })}
            />
          </div>
          <PairInput
            label={t('content.lineageIntro')}
            value={lineage.intro}
            multiline
            rows={3}
            onChange={(v) => patch({ intro: v })}
          />
        </HeroSection>

        <HeroSection
          label={t('content.lineageSecStats')}
          count={lineage.stats.length}
          dirty={dirtyStats}
          open={openSections.has('stats')}
          onToggle={() => toggleSection('stats')}
        >
          <StatRowsEditor
            label={t('content.lineageSecStats')}
            addLabel={t('content.lineageAddStat')}
            stats={lineage.stats}
            onChange={(stats) => patch({ stats })}
          />
        </HeroSection>

        <HeroSection
          label={t('content.lineageSecShajrah')}
          count={lineage.shajrah.chain.length}
          dirty={dirtyShajrah}
          open={openSections.has('shajrah')}
          onToggle={() => toggleSection('shajrah')}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <PairInput
              label={t('content.lineageShajrahButton')}
              value={lineage.shajrah.button}
              onChange={(v) => patch({ shajrah: { ...lineage.shajrah, button: v } })}
            />
            <PairInput
              label={t('content.lineageShajrahTitle')}
              value={lineage.shajrah.title}
              onChange={(v) => patch({ shajrah: { ...lineage.shajrah, title: v } })}
            />
          </div>
          <PairInput
            label={t('content.lineageShajrahSubtitle')}
            value={lineage.shajrah.subtitle}
            onChange={(v) => patch({ shajrah: { ...lineage.shajrah, subtitle: v } })}
          />
          <div>
            <p className="lbl">{t('content.lineageChain')}</p>
            <div className="space-y-2">
              {lineage.shajrah.chain.map((entry, i) => (
                <CollapsibleItemRow
                  key={i}
                  label={t('content.lineageChain')}
                  index={i}
                  open={!closedChain.has(i)}
                  onToggle={() => toggleRow(setClosedChain, i)}
                  onRemove={() =>
                    patch({
                      shajrah: {
                        ...lineage.shajrah,
                        chain: lineage.shajrah.chain.filter((_, j) => j !== i),
                      },
                    })
                  }
                  removeLabel={t('content.removeItem')}
                  preview={<span className="truncate">{(entry.bn || entry.en).trim() || '—'}</span>}
                >
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      className="inp"
                      aria-label={`${t('content.lineageChain')} (বাংলা)`}
                      value={entry.bn}
                      onChange={(e) =>
                        patch({
                          shajrah: {
                            ...lineage.shajrah,
                            chain: lineage.shajrah.chain.map((c, j) =>
                              j === i ? { ...c, bn: e.target.value } : c,
                            ),
                          },
                        })
                      }
                    />
                    <input
                      className="inp"
                      dir="ltr"
                      aria-label={`${t('content.lineageChain')} (English)`}
                      value={entry.en}
                      onChange={(e) =>
                        patch({
                          shajrah: {
                            ...lineage.shajrah,
                            chain: lineage.shajrah.chain.map((c, j) =>
                              j === i ? { ...c, en: e.target.value } : c,
                            ),
                          },
                        })
                      }
                    />
                  </div>
                </CollapsibleItemRow>
              ))}
            </div>
            <button
              type="button"
              className="btn-soft mt-2 !px-3 !py-1.5 !text-[12.5px]"
              onClick={() =>
                patch({
                  shajrah: {
                    ...lineage.shajrah,
                    chain: [...lineage.shajrah.chain, emptyPair()],
                  },
                })
              }
            >
              <Plus size={14} aria-hidden="true" className="mr-1 inline" />
              {t('content.lineageAddChain')}
            </button>
          </div>
          <PairInput
            label={t('content.lineageShajrahFootnote')}
            value={lineage.shajrah.footnote}
            multiline
            onChange={(v) => patch({ shajrah: { ...lineage.shajrah, footnote: v } })}
          />
        </HeroSection>
      </div>
    </Panel>
  );
}

function HomeAboutPanel({
  homeIntro,
  about,
  hero: heroInitial,
  lineage: lineageInitial,
  leadership: leadershipInitial,
}: {
  homeIntro: Record<Locale, string> | null;
  about: AboutContent | null;
  hero: HeroContent | null;
  lineage: LineageContent | null;
  /** Typed rows (API ids included) — the নেতৃত্ব tab syncs these. */
  leadership: LeadershipEntry[];
}) {
  const t = useTranslations('admin');
  const router = useRouter();
  const [lang, setLang] = useState<Locale>('bn');
  const [intro, setIntro] = useState<Record<Locale, string>>(homeIntro ?? { bn: '', en: '' });
  const [aboutIntro, setAboutIntro] = useState<Array<Record<Locale, string>>>(about?.intro ?? []);
  const [location, setLocation] = useState<Array<Record<Locale, string>>>(about?.location ?? []);
  const [aims, setAims] = useState<Array<Record<Locale, string>>>(about?.aims ?? []);
  const [orgs, setOrgs] = useState<Array<Record<Locale, string>>>(about?.organisations ?? []);
  const [leadership, setLeadership] = useState<LeadershipEntry[]>(() => leadershipInitial);
  const [hero, setHero] = useState<HeroContent>(() => heroInitial ?? emptyHero());
  const [lineage, setLineage] = useState<LineageContent>(() => lineageInitial ?? emptyLineage());
  const [homeTab, setHomeTab] = useState<'hero' | 'lineage' | 'intro' | 'about' | 'leadership'>('hero');
  const [busy, setBusy] = useState(false);
  const [photoPick, setPhotoPick] = useState<number | null>(null);
  const [closedLeaders, setClosedLeaders] = useState<Set<number>>(() =>
    defaultClosedRows(leadershipInitial.length),
  );

  const current = JSON.stringify({ intro, aboutIntro, location, aims, orgs, leadership, hero, lineage });
  const initial = useMemo(
    () =>
      JSON.stringify({
        intro: homeIntro ?? { bn: '', en: '' },
        aboutIntro: about?.intro ?? [],
        location: about?.location ?? [],
        aims: about?.aims ?? [],
        orgs: about?.organisations ?? [],
        leadership: leadershipInitial,
        hero: heroInitial ?? emptyHero(),
        lineage: lineageInitial ?? emptyLineage(),
      }),
    [homeIntro, about, heroInitial, lineageInitial, leadershipInitial],
  );
  const dirty = current !== initial;
  const tabDirty: Record<typeof homeTab, boolean> = {
    hero: JSON.stringify(hero) !== JSON.stringify(heroInitial ?? emptyHero()),
    lineage: JSON.stringify(lineage) !== JSON.stringify(lineageInitial ?? emptyLineage()),
    intro:
      JSON.stringify(intro) !== JSON.stringify(homeIntro ?? { bn: '', en: '' }),
    about:
      JSON.stringify({ aboutIntro, location, aims, orgs }) !==
      JSON.stringify({
        aboutIntro: about?.intro ?? [],
        location: about?.location ?? [],
        aims: about?.aims ?? [],
        orgs: about?.organisations ?? [],
      }),
    leadership: JSON.stringify(leadership) !== JSON.stringify(leadershipInitial),
  };

  function reset() {
    setIntro(homeIntro ?? { bn: '', en: '' });
    setAboutIntro(about?.intro ?? []);
    setLocation(about?.location ?? []);
    setAims(about?.aims ?? []);
    setOrgs(about?.organisations ?? []);
    setLeadership(leadershipInitial);
    setHero(heroInitial ?? emptyHero());
    setLineage(lineageInitial ?? emptyLineage());
  }

  /** Typed-row diff sync against /leadership/: PATCH kept ids, POST new
   *  rows, DELETE removed ones; adopts returned ids for created rows
   *  so the next save PATCHes instead of duplicating. Deletes run last
   *  and only when every create/update landed, so a failed save never
   *  removes rows while keeping stale edits. */
  async function syncLeadership(next: LeadershipEntry[]): Promise<boolean> {
    if (!API_ENABLED) return true;
    const kept = new Set(next.filter((l) => l.id).map((l) => l.id));
    const removedIds = leadershipInitial
      .filter((l) => l.id && !kept.has(l.id))
      .map((l) => l.id as number);
    const ops: Array<{ listIdx?: number; p: Promise<unknown> }> = [];
    next.forEach((l, i) => {
      const body = JSON.stringify({
        name_bn: l.name.bn,
        name_en: l.name.en,
        role_bn: l.role.bn,
        role_en: l.role.en,
        era_bn: l.era?.bn ?? '',
        era_en: l.era?.en ?? '',
        bio_bn: l.bio?.bn ?? '',
        bio_en: l.bio?.en ?? '',
        quote_bn: l.quote?.bn ?? '',
        quote_en: l.quote?.en ?? '',
        photo: l.photoId ?? null,
        verify: l.verify,
        sort_order: i,
      });
      ops.push(
        l.id
          ? { p: apiJson(`/api/v1/content/leadership/${l.id}/`, { method: 'PATCH', body }) }
          : { listIdx: i, p: apiJson('/api/v1/content/leadership/', { method: 'POST', body }) },
      );
    });
    const results = await Promise.allSettled(ops.map((o) => o.p));
    if (!results.every((r) => r.status === 'fulfilled')) return false;
    const created = ops
      .map((o, i) => ({ o, i }))
      .filter(({ o }) => o.listIdx !== undefined);
    if (created.length) {
      setLeadership((list) =>
        list.map((l, j) => {
          const hit = created.find(({ o }) => o.listIdx === j);
          if (!hit) return l;
          const res = results[hit.i];
          return res.status === 'fulfilled'
            ? { ...l, id: (res.value as { id: number }).id }
            : l;
        }),
      );
    }
    if (removedIds.length) {
      const del = await Promise.allSettled(
        removedIds.map((id) =>
          apiFetch(`/api/v1/content/leadership/${id}/`, { method: 'DELETE' }).then((r) => {
            if (!r.ok) throw new Error('leadership delete failed');
          }),
        ),
      );
      if (!del.every((r) => r.status === 'fulfilled')) return false;
    }
    return true;
  }

  async function save() {
    setBusy(true);
    const clean = (list: Array<Record<Locale, string>>) => list.filter((x) => x.bn.trim() || x.en.trim());
    const hasText = (v: Record<Locale, string>) => Boolean(v.bn.trim() || v.en.trim());
    const cleanLineage: LineageContent = {
      ...lineage,
      stats: lineage.stats.filter(
        (s) => hasText(s.label) && Number.isFinite(Number(s.value)),
      ),
      shajrah: {
        ...lineage.shajrah,
        chain: lineage.shajrah.chain.filter(hasText),
      },
    };
    const [okHome, okAbout, okHero, okLineage, okLeaders] = await Promise.all([
      attempt('/api/v1/content/home-intro/', intro),
      attempt('/api/v1/content/about/', {
        intro: clean(aboutIntro),
        location: clean(location),
        aims: clean(aims),
        organisations: clean(orgs),
      }),
      attempt('/api/v1/content/hero/', {
        ...hero,
        ctas: hero.ctas.filter((c) => hasText(c.label)),
        stats: hero.stats.filter(
          (s) => hasText(s.label) && Number.isFinite(Number(s.value)),
        ),
        routine: {
          ...hero.routine,
          items: hero.routine.items.filter(
            (i) => hasText(i.name) && /^\d{2}:\d{2}$/.test(i.time),
          ),
        },
        quotes: hero.quotes.filter((q) => hasText(q.text)),
      }),
      attempt('/api/v1/content/lineage/', cleanLineage),
      syncLeadership(leadership.filter((l) => hasText(l.name))),
    ]);
    setBusy(false);
    if (okHome && okAbout && okHero && okLineage && okLeaders) {
      fdsToast(API_ENABLED ? t('actions.saved') : t('actions.demoSubmitNote'), API_ENABLED ? 'ok' : 'info');
      router.refresh();
    } else {
      fdsToast(t('actions.requestFailed'), 'err');
    }
  }

  const homeTabs = [
    { id: 'hero', label: t('content.homeTabHero') },
    { id: 'lineage', label: t('content.homeTabLineage') },
    { id: 'intro', label: t('content.homeTabIntro') },
    { id: 'about', label: t('content.homeTabAbout') },
    { id: 'leadership', label: t('content.homeTabLeadership') },
  ] as const;

  return (
    <div className="space-y-4 pb-20">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={t('content.sections.home')}>
        {homeTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={homeTab === tab.id}
            onClick={() => setHomeTab(tab.id)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-[13px] font-semibold transition-colors',
              homeTab === tab.id
                ? 'border-transparent bg-[var(--adm-emerald)] text-white'
                : 'border-[var(--adm-line)] bg-white hover:border-[var(--adm-emerald)]',
            )}
          >
            {tab.label}
            {tabDirty[tab.id] ? (
              <span
                aria-hidden="true"
                className={cn('h-1.5 w-1.5 rounded-full', homeTab === tab.id ? 'bg-[#e8c15a]' : 'bg-[#d4af37]')}
              />
            ) : null}
          </button>
        ))}
      </div>

      {homeTab === 'intro' ? (
      <Panel title={t('content.homeTitle')}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="muted text-[12.5px] leading-5">{t('content.homeAboutNote')}</p>
          <LangTabs lang={lang} onChange={setLang} />
        </div>
        <RichTextEditor
          key={lang}
          value={intro[lang]}
          onChange={(html) => setIntro((v) => ({ ...v, [lang]: html }))}
          minHeight={110}
        />
      </Panel>
      ) : null}

      {homeTab === 'about' ? (
      <Panel title={t('content.aboutTitle')}>
        <div className="space-y-5">
          <BilingualListEditor label={t('content.aboutIntro')} items={aboutIntro} setItems={setAboutIntro} multiline />
          <BilingualListEditor label={t('content.aboutLocation')} items={location} setItems={setLocation} />
          <BilingualListEditor label={t('content.aboutAims')} items={aims} setItems={setAims} />
          <BilingualListEditor label={t('content.aboutOrgs')} items={orgs} setItems={setOrgs} />

        </div>
      </Panel>
      ) : null}

      {homeTab === 'leadership' ? (
      <Panel title={t('content.leadership')}>
        <div className="space-y-2">
          {leadership.map((leader, i) => (
            <CollapsibleItemRow
              key={i}
              label={t('content.leadership')}
              index={i}
              open={!closedLeaders.has(i)}
              onToggle={() => toggleRow(setClosedLeaders, i)}
              onRemove={() => setLeadership((list) => list.filter((_, j) => j !== i))}
              removeLabel={t('content.removeItem')}
              preview={
                <>
                  <span className="truncate font-semibold">
                    {(leader.name.bn || leader.name.en).trim() || '—'}
                  </span>
                  {(leader.role.bn || leader.role.en).trim() ? (
                    <span className="muted flex-none truncate text-[11px]">
                      {leader.role.bn || leader.role.en}
                    </span>
                  ) : null}
                  {leader.verify ? <span className="chip cat-amber flex-none">!</span> : null}
                </>
              }
            >
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  className="inp"
                  aria-label={`${t('content.leaderName')} (বাংলা)`}
                  placeholder={t('content.leaderName')}
                  value={leader.name.bn}
                  onChange={(e) => setLeadership((list) => list.map((l, j) => (j === i ? { ...l, name: { ...l.name, bn: e.target.value } } : l)))}
                />
                <input
                  className="inp"
                  dir="ltr"
                  aria-label={`${t('content.leaderName')} (English)`}
                  placeholder={t('content.leaderName')}
                  value={leader.name.en}
                  onChange={(e) => setLeadership((list) => list.map((l, j) => (j === i ? { ...l, name: { ...l.name, en: e.target.value } } : l)))}
                />
                <input
                  className="inp"
                  aria-label={`${t('content.leaderRole')} (বাংলা)`}
                  placeholder={t('content.leaderRole')}
                  value={leader.role.bn}
                  onChange={(e) => setLeadership((list) => list.map((l, j) => (j === i ? { ...l, role: { ...l.role, bn: e.target.value } } : l)))}
                />
                <input
                  className="inp"
                  dir="ltr"
                  aria-label={`${t('content.leaderRole')} (English)`}
                  placeholder={t('content.leaderRole')}
                  value={leader.role.en}
                  onChange={(e) => setLeadership((list) => list.map((l, j) => (j === i ? { ...l, role: { ...l.role, en: e.target.value } } : l)))}
                />
              </div>
              <PairInput
                label={t('content.leaderEra')}
                value={leader.era ?? emptyPair()}
                onChange={(v) => setLeadership((list) => list.map((l, j) => (j === i ? { ...l, era: v } : l)))}
              />
              <PairInput
                label={t('content.leaderBio')}
                value={leader.bio ?? emptyPair()}
                multiline
                rows={3}
                onChange={(v) => setLeadership((list) => list.map((l, j) => (j === i ? { ...l, bio: v } : l)))}
              />
              <PairInput
                label={t('content.leaderQuote')}
                value={leader.quote ?? emptyPair()}
                multiline
                rows={2}
                onChange={(v) => setLeadership((list) => list.map((l, j) => (j === i ? { ...l, quote: v } : l)))}
              />
              <div className="flex flex-wrap items-center gap-2">
                {leader.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- API media asset
                  <img src={leader.photoUrl} alt="" className="h-10 w-10 flex-none rounded-lg object-cover" />
                ) : (
                  <span className="grid h-10 w-10 flex-none place-items-center rounded-lg border border-[var(--adm-line)] bg-white text-[#85958c]">
                    <Users size={16} aria-hidden="true" />
                  </span>
                )}
                <button
                  type="button"
                  className="btn-soft !px-3 !py-1.5 !text-[12.5px]"
                  onClick={() => setPhotoPick(i)}
                >
                  <Images size={14} aria-hidden="true" className="mr-1 inline" />
                  {t('content.photoPick')}
                </button>
                {leader.photoId || leader.photoUrl ? (
                  <button
                    type="button"
                    className="btn-line !px-3 !py-1.5 !text-[12.5px]"
                    onClick={() =>
                      setLeadership((list) =>
                        list.map((l, j) => (j === i ? { ...l, photoId: undefined, photoUrl: undefined } : l)),
                      )
                    }
                  >
                    {t('content.photoRemove')}
                  </button>
                ) : null}
                <span className="flex-1" />
                <label className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold whitespace-nowrap">
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={leader.verify}
                    onChange={(e) => setLeadership((list) => list.map((l, j) => (j === i ? { ...l, verify: e.target.checked } : l)))}
                  />
                  {t('content.needsVerification')}
                </label>
              </div>
            </CollapsibleItemRow>
          ))}
        </div>
        <button
          type="button"
          className="btn-soft mt-2 !px-3 !py-1.5 !text-[12.5px]"
          onClick={() =>
            setLeadership((list) => [...list, { name: { bn: '', en: '' }, role: { bn: '', en: '' }, verify: false }])
          }
        >
          <Plus size={14} aria-hidden="true" className="mr-1 inline" />
          {t('content.addLeader')}
        </button>
        {photoPick !== null ? (
          <MediaPickerModal
            onClose={() => setPhotoPick(null)}
            onSelect={(asset) => {
              setLeadership((list) =>
                list.map((l, j) => (j === photoPick ? { ...l, photoId: asset.id, photoUrl: asset.url } : l)),
              );
              setPhotoPick(null);
            }}
          />
        ) : null}
      </Panel>
      ) : null}

      {homeTab === 'hero' ? <HeroFields hero={hero} setHero={setHero} initial={heroInitial} /> : null}

      {homeTab === 'lineage' ? (
        <LineageFields lineage={lineage} setLineage={setLineage} initial={lineageInitial} />
      ) : null}

      {dirty ? <DirtyBar busy={busy} onSave={() => void save()} onDiscard={reset} /> : null}
    </div>
  );
}

/* -------------------------------- History ------------------------------- */

function HistoryPanel({
  history,
  setHistory,
  persistOrder,
  onDelete,
  section,
  locale,
  onCreate,
  onEdit,
}: {
  history: HistoryEntry[];
  setHistory: React.Dispatch<React.SetStateAction<HistoryEntry[]>>;
  persistOrder: (list: HistoryEntry[]) => Promise<void>;
  onDelete: (entry: HistoryEntry) => Promise<void>;
  /** History-section heading doc (server baseline). */
  section: HistorySectionContent | null;
  locale: Locale;
  onCreate: () => void;
  onEdit: (entry: HistoryEntry) => void;
}) {
  const t = useTranslations('admin');
  const router = useRouter();
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [heading, setHeading] = useState<Record<Locale, string>>(
    section?.heading ?? { bn: '', en: '' },
  );
  const [headingBusy, setHeadingBusy] = useState(false);
  const headingDirty =
    JSON.stringify(heading) !== JSON.stringify(section?.heading ?? { bn: '', en: '' });

  async function saveHeading() {
    setHeadingBusy(true);
    const ok = await attempt('/api/v1/content/history-section/', { heading });
    setHeadingBusy(false);
    if (ok) {
      fdsToast(API_ENABLED ? t('actions.saved') : t('actions.demoSubmitNote'), API_ENABLED ? 'ok' : 'info');
      router.refresh();
    } else {
      fdsToast(t('actions.requestFailed'), 'err');
    }
  }

  async function remove(entry: HistoryEntry) {
    if (!window.confirm(t('content.deleteConfirm'))) return;
    setHistory((list) => list.filter((h) => h.id !== entry.id));
    await onDelete(entry);
  }

  function moveEntry(idx: number, dir: -1 | 1) {
    const next = move(history, idx, idx + dir);
    setHistory(next);
    void persistOrder(next);
  }

  return (
    <Panel title={t('content.historyTitle')}>
      <div className="mb-3 grid gap-2 rounded-lg border border-[var(--adm-line)] bg-[#fbfdfc] p-3 sm:grid-cols-[1fr_1fr_auto]">
        <input
          className="inp"
          aria-label={`${t('content.historyHeading')} (বাংলা)`}
          placeholder={`${t('content.historyHeading')} (বাংলা)`}
          value={heading.bn}
          onChange={(e) => setHeading((h) => ({ ...h, bn: e.target.value }))}
        />
        <input
          className="inp"
          dir="ltr"
          aria-label={`${t('content.historyHeading')} (English)`}
          placeholder={`${t('content.historyHeading')} (English)`}
          value={heading.en}
          onChange={(e) => setHeading((h) => ({ ...h, en: e.target.value }))}
        />
        <button
          type="button"
          className="btn-gold !px-3 !py-1.5 !text-[12.5px]"
          disabled={!headingDirty || headingBusy}
          onClick={() => void saveHeading()}
        >
          {t('content.saveHeading')}
        </button>
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <p className="muted flex flex-1 items-center gap-1.5 text-[12.5px]">
          <GripVertical size={14} aria-hidden="true" /> {t('content.historyNote')}
        </p>
        <button type="button" className="btn-gold !px-3 !py-1.5 !text-[12.5px]" onClick={onCreate}>
          <Plus size={14} aria-hidden="true" className="mr-1 inline" />
          {t('content.addEntry')}
        </button>
      </div>

      {history.length === 0 ? (
        <EmptyNote text={t('content.emptyNotices')} />
      ) : (
        <ol className="space-y-2">
          {history.map((h, idx) => (
            <li
              key={h.id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragIdx === null || dragIdx === idx) return;
                setHistory((list) => move(list, dragIdx, idx));
                setDragIdx(idx);
              }}
              onDragEnd={() => {
                setDragIdx(null);
                void persistOrder(history);
              }}
              className={cn(
                'flex items-center gap-2 rounded-lg border border-[var(--adm-line)] bg-white px-3 py-2.5',
                dragIdx === idx && 'opacity-50 shadow-lg',
              )}
            >
              <span className="cursor-grab text-[#9db3a8]" aria-hidden="true">
                <GripVertical size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-bold">
                  {pickLocalized(h.title, locale)}
                  {h.verify ? <VerifyTag locale={locale} /> : null}
                </p>
                <p className="muted truncate text-[11.5px]">{pickLocalized(h.dateLabel, locale)}</p>
              </div>
              <IconBtn label={t('content.moveUp')} disabled={idx === 0} onClick={() => moveEntry(idx, -1)}>
                <ChevronUp size={16} />
              </IconBtn>
              <IconBtn label={t('content.moveDown')} disabled={idx === history.length - 1} onClick={() => moveEntry(idx, 1)}>
                <ChevronDown size={16} />
              </IconBtn>
              <IconBtn label={t('content.edit')} onClick={() => onEdit(h)}>
                <Pencil size={15} />
              </IconBtn>
              <IconBtn label={t('content.delete')} danger onClick={() => void remove(h)}>
                <Trash2 size={15} />
              </IconBtn>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

/* -------------------------------- Contact ------------------------------- */

function ContactPanel({
  contact,
  section,
}: {
  contact: ContactInfo | null;
  /** Contact-section doc (heading + travel/etiquette lists). */
  section: ContactSectionContent | null;
}) {
  const t = useTranslations('admin');
  const router = useRouter();
  const [addressBn, setAddressBn] = useState(contact?.address.bn ?? '');
  const [addressEn, setAddressEn] = useState(contact?.address.en ?? '');
  const [phones, setPhones] = useState<string[]>(contact?.phones?.length ? contact.phones : ['']);
  const [emailBn, setEmailBn] = useState(contact?.email.bn ?? '');
  const [emailEn, setEmailEn] = useState(contact?.email.en ?? '');
  const [hoursBn, setHoursBn] = useState(contact?.officeHours.bn ?? '');
  const [hoursEn, setHoursEn] = useState(contact?.officeHours.en ?? '');
  const [phonesVerify, setPhonesVerify] = useState(contact?.phonesNeedVerification ?? false);
  const [hoursVerify, setHoursVerify] = useState(contact?.officeHoursNeedVerification ?? false);
  const [mapQuery, setMapQuery] = useState(contact?.mapQuery ?? '');
  const [secHeading, setSecHeading] = useState<Record<Locale, string>>(
    section?.heading ?? { bn: '', en: '' },
  );
  const [secRoad, setSecRoad] = useState<Array<Record<Locale, string>>>(section?.road ?? []);
  const [secRail, setSecRail] = useState<Array<Record<Locale, string>>>(section?.rail ?? []);
  const [secEtiquette, setSecEtiquette] = useState<Array<Record<Locale, string>>>(
    section?.etiquette ?? [],
  );
  const [busy, setBusy] = useState(false);

  const current = JSON.stringify({
    addressBn, addressEn, phones, emailBn, emailEn, hoursBn, hoursEn,
    phonesVerify, hoursVerify, mapQuery, secHeading, secRoad, secRail, secEtiquette,
  });
  const initial = useMemo(
    () =>
      JSON.stringify({
        addressBn: contact?.address.bn ?? '',
        addressEn: contact?.address.en ?? '',
        phones: contact?.phones?.length ? contact.phones : [''],
        emailBn: contact?.email.bn ?? '',
        emailEn: contact?.email.en ?? '',
        hoursBn: contact?.officeHours.bn ?? '',
        hoursEn: contact?.officeHours.en ?? '',
        phonesVerify: contact?.phonesNeedVerification ?? false,
        hoursVerify: contact?.officeHoursNeedVerification ?? false,
        mapQuery: contact?.mapQuery ?? '',
        secHeading: section?.heading ?? { bn: '', en: '' },
        secRoad: section?.road ?? [],
        secRail: section?.rail ?? [],
        secEtiquette: section?.etiquette ?? [],
      }),
    [contact, section],
  );
  const dirty = current !== initial;

  function reset() {
    setAddressBn(contact?.address.bn ?? '');
    setAddressEn(contact?.address.en ?? '');
    setPhones(contact?.phones?.length ? contact.phones : ['']);
    setEmailBn(contact?.email.bn ?? '');
    setEmailEn(contact?.email.en ?? '');
    setHoursBn(contact?.officeHours.bn ?? '');
    setHoursEn(contact?.officeHours.en ?? '');
    setPhonesVerify(contact?.phonesNeedVerification ?? false);
    setHoursVerify(contact?.officeHoursNeedVerification ?? false);
    setMapQuery(contact?.mapQuery ?? '');
    setSecHeading(section?.heading ?? { bn: '', en: '' });
    setSecRoad(section?.road ?? []);
    setSecRail(section?.rail ?? []);
    setSecEtiquette(section?.etiquette ?? []);
  }

  async function save() {
    setBusy(true);
    const payload: ContactInfo = {
      address: { bn: addressBn, en: addressEn || addressBn },
      phones: phones.map((s) => s.trim()).filter(Boolean),
      phonesNeedVerification: phonesVerify,
      email: { bn: emailBn, en: emailEn || emailBn },
      officeHours: { bn: hoursBn, en: hoursEn || hoursBn },
      officeHoursNeedVerification: hoursVerify,
      mapQuery: mapQuery || [addressEn || addressBn].filter(Boolean).join(', '),
    };
    const sectionDoc = {
      heading: secHeading,
      road: secRoad,
      rail: secRail,
      etiquette: secEtiquette,
    };
    const [okInfo, okSection] = await Promise.all([
      attempt('/api/v1/content/contact-info/', payload),
      attempt('/api/v1/content/contact-section/', sectionDoc),
    ]);
    setBusy(false);
    if (okInfo && okSection) {
      fdsToast(API_ENABLED ? t('actions.saved') : t('actions.demoSubmitNote'), API_ENABLED ? 'ok' : 'info');
      router.refresh();
    } else {
      fdsToast(t('actions.requestFailed'), 'err');
    }
  }

  return (
    <div className="pb-20">
      <Panel title={t('content.contactTitle')}>
        <p className="muted mb-4 text-[12.5px] leading-5">{t('content.contactNote')}</p>
        <div className="grid gap-4 xl:grid-cols-2">
          <section className="rounded-lg border border-[var(--adm-line)] bg-[#fbfdfc] p-3.5">
            <h3 className="mb-2 flex items-center gap-2 text-[13.5px] font-bold">
              <Landmark size={16} aria-hidden="true" /> {t('settings.branch')}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField label="বাংলা" value={addressBn} onChange={setAddressBn} />
              <TextField label="English" value={addressEn} onChange={setAddressEn} dir="ltr" />
            </div>
          </section>

          <section className="rounded-lg border border-[var(--adm-line)] bg-[#fbfdfc] p-3.5">
            <h3 className="mb-2 flex items-center gap-2 text-[13.5px] font-bold">
              <Phone size={16} aria-hidden="true" /> {t('content.phone')}
            </h3>
            <div className="space-y-2">
              {phones.map((phone, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    className="inp flex-1"
                    dir="ltr"
                    aria-label={`${t('content.phone')} ${i + 1}`}
                    value={phone}
                    onChange={(e) => setPhones((list) => list.map((x, j) => (j === i ? e.target.value : x)))}
                  />
                  <IconBtn label={t('content.removeItem')} danger onClick={() => setPhones((list) => list.filter((_, j) => j !== i))}>
                    <Trash2 size={15} />
                  </IconBtn>
                </div>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <button type="button" className="btn-soft !px-3 !py-1.5 !text-[12.5px]" onClick={() => setPhones((list) => [...list, ''])}>
                <Plus size={14} aria-hidden="true" className="mr-1 inline" />
                {t('content.phone')}
              </button>
              <label className="inline-flex items-center gap-2 text-[12.5px] font-semibold">
                <input type="checkbox" className="h-4 w-4" checked={phonesVerify} onChange={(e) => setPhonesVerify(e.target.checked)} />
                {t('content.needsVerification')}
              </label>
            </div>
          </section>

          <section className="rounded-lg border border-[var(--adm-line)] bg-[#fbfdfc] p-3.5">
            <h3 className="mb-2 flex items-center gap-2 text-[13.5px] font-bold">
              <Mail size={16} aria-hidden="true" /> {t('content.email')}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField label="বাংলা" value={emailBn} onChange={setEmailBn} />
              <TextField label="English" value={emailEn} onChange={setEmailEn} dir="ltr" />
            </div>
          </section>

          <section className="rounded-lg border border-[var(--adm-line)] bg-[#fbfdfc] p-3.5">
            <h3 className="mb-2 flex items-center gap-2 text-[13.5px] font-bold">
              <Clock size={16} aria-hidden="true" /> {t('settings.officeNote')}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField label="বাংলা" value={hoursBn} onChange={setHoursBn} />
              <TextField label="English" value={hoursEn} onChange={setHoursEn} dir="ltr" />
            </div>
            <label className="mt-2 inline-flex items-center gap-2 text-[12.5px] font-semibold">
              <input type="checkbox" className="h-4 w-4" checked={hoursVerify} onChange={(e) => setHoursVerify(e.target.checked)} />
              {t('content.needsVerification')}
            </label>
          </section>

          <div className="xl:col-span-2">
            <TextField label={t('content.mapQuery')} value={mapQuery} onChange={setMapQuery} dir="ltr" />
          </div>
        </div>
      </Panel>

      <Panel title={t('content.contactSectionTitle')}>
        <p className="muted mb-4 text-[12.5px] leading-5">{t('content.contactSectionNote')}</p>
        <div className="space-y-5">
          <PairInput
            label={t('content.headingLabel')}
            value={secHeading}
            onChange={setSecHeading}
          />
          <BilingualListEditor
            label={t('content.contactRoad')}
            items={secRoad}
            setItems={setSecRoad}
          />
          <BilingualListEditor
            label={t('content.contactRail')}
            items={secRail}
            setItems={setSecRail}
          />
          <BilingualListEditor
            label={t('content.contactEtiquette')}
            items={secEtiquette}
            setItems={setSecEtiquette}
          />
        </div>
      </Panel>

      {dirty ? <DirtyBar busy={busy} onSave={() => void save()} onDiscard={reset} /> : null}
    </div>
  );
}

/* ------------------------------- Primitives ------------------------------ */

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border border-[var(--adm-line)] bg-white shadow-[0_1px_2px_rgba(23,35,29,0.05)]">
      <div className="border-b border-[var(--adm-line)] px-4 py-3">
        <h2 className="text-[15px] font-semibold">{title}</h2>
      </div>
      <div className="p-4 pt-3">{children}</div>
    </section>
  );
}

function DirtyBar({ busy, onSave, onDiscard }: { busy: boolean; onSave: () => void; onDiscard: () => void }) {
  const t = useTranslations('admin');
  return (
    <div className="sticky bottom-3 z-20 mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-[#17231d] px-4 py-3 text-white shadow-[0_12px_32px_rgba(23,35,29,0.35)]">
      <span className="flex flex-1 items-center gap-2 text-[13px] font-semibold">
        <TriangleAlert size={16} aria-hidden="true" className="text-[#e8c15a]" />
        {t('content.unsavedChanges')}
      </span>
      <button
        type="button"
        className="rounded-lg bg-white/10 px-3.5 py-2 text-[12.5px] font-bold transition-colors hover:bg-white/20"
        onClick={onDiscard}
      >
        {t('content.discardChanges')}
      </button>
      <button type="button" className="btn-gold !px-4 !py-2 !text-[12.5px]" disabled={busy} onClick={onSave}>
        {t('content.saveChanges')}
      </button>
    </div>
  );
}

function SearchField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const t = useTranslations('admin');
  return (
    <label className="relative min-w-[200px] flex-1 sm:max-w-xs">
      <Search size={15} aria-hidden="true" className="muted pointer-events-none absolute top-1/2 left-3 -translate-y-1/2" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t('searchPlaceholder')}
        className="inp w-full !pl-9"
        aria-label={t('searchPlaceholder')}
      />
    </label>
  );
}

function TextField({
  label,
  value,
  onChange,
  rows,
  dir,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  dir?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="lbl">{label}</label>
      {rows ? (
        <textarea className="inp" rows={rows} dir={dir} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className="inp" dir={dir} value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}

function IconBtn({
  children,
  label,
  onClick,
  disabled,
  danger,
}: {
  children: ReactNode;
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'icon-btn grid h-8 w-8 flex-none place-items-center disabled:cursor-not-allowed disabled:opacity-40',
        danger && 'hover:!border-[#b23a28] hover:!text-[#b23a28]',
      )}
    >
      {children}
    </button>
  );
}

function EmptyNote({ text }: { text: string }) {
  return (
    <div className="rounded-lg border border-dashed border-[#cfd9d4] bg-[#f7f9f8] px-5 py-8 text-center">
      <p className="muted text-[13px] font-semibold">{text}</p>
    </div>
  );
}
