import type { Locale } from '@/i18n/routing';

export type NoticeCategory =
  | 'mahfil'
  | 'madrasa'
  | 'meeting'
  | 'news'
  | 'general';

/** Editorial kind of an Article row (backend `kind`). */
export type ArticleKind = 'notice' | 'news' | 'blog';
export type ArticleStatus = 'draft' | 'published' | 'scheduled' | 'archived';

/** Shared editorial fields (backend EditorialFields). API mode only. */
export interface EditorialFields {
  status?: ArticleStatus;
  excerpt?: Record<Locale, string>;
  coverImageId?: number | null;
  coverImageUrl?: string;
  authorName?: string;
  publishedAt?: string;
  expiresAt?: string | null;
  seoTitle?: Record<Locale, string>;
  seoDescription?: Record<Locale, string>;
  seoImageUrl?: string;
}

/** A CMS page (Page model) served at /{slug} — published only. */
export interface CmsPage extends EditorialFields {
  slug: string;
  title: Record<Locale, string>;
  /** Rich-text HTML (sanitized server-side) or legacy plain text. */
  body: Record<Locale, string>;
  status: 'published' | 'draft';
  updatedAt?: string;
  template?: string;
}

export interface Notice extends EditorialFields {
  id: string;
  slug: string;
  kind?: ArticleKind;
  /** ISO date (API mode) — template adapters need it; mock notices omit it. */
  dateISO?: string;
  category: NoticeCategory;
  title: Record<Locale, string>;
  body: Record<Locale, string>;
  dateLabel: Record<Locale, string>;
  pinned?: boolean;
  /** Institution slug this notice belongs to, when relevant. */
  institutionSlug?: string;
  attachments?: { label: Record<Locale, string>; href: string }[];
  tags?: Array<{ slug: string; name: Record<Locale, string> }>;
}

/** Blog/news face of the Article model (kind=blog). */
export type Article = Notice;

export interface LeadershipEntry {
  /** API row id (typed rows only) — admin PATCH/DELETE sync. */
  id?: number;
  name: Record<Locale, string>;
  role: Record<Locale, string>;
  /** Lifespan / era label, e.g. "১৮৪০–১৯১৭ • 1840–1917". */
  era?: Record<Locale, string>;
  /** Name/title/photo awaiting Darbar confirmation — render VerifyTag. */
  verify: boolean;
  photoUrl?: string;
  /** MediaAsset id for the API `photo` field (admin writes). */
  photoId?: number;
  bio?: Record<Locale, string>;
  quote?: Record<Locale, string>;
}

export interface AboutContent {
  intro: Record<Locale, string>[];
  location: Record<Locale, string>[];
  leadership: LeadershipEntry[];
  aims: Record<Locale, string>[];
  organisations: Record<Locale, string>[];
}

/** Lineage section document (backend `lineage_content` setting — the
 *  "সিলসিলা ও মাশায়েখ" section on the home and about pages). Every
 *  field is optional at the API boundary (empty DB returns {}); the
 *  repository normalizes to this full shape and falls back to the
 *  template defaults until the CMS document is first saved. */
export interface LineageContent {
  heading: Record<Locale, string>;
  /** Arabic calligraphy line above the intro (single string, RTL). */
  calligraphy: string;
  intro: Record<Locale, string>;
  /** Same shape as hero stats (value + suffix + bilingual label). */
  stats: HeroStat[];
  shajrah: {
    button: Record<Locale, string>;
    title: Record<Locale, string>;
    subtitle: Record<Locale, string>;
    /** Chain entries top-to-bottom. */
    chain: Array<Record<Locale, string>>;
    footnote: Record<Locale, string>;
  };
}

/** History section document (backend `history_section` setting — the
 *  "ইতিহাস ও ঐতিহ্য" heading). Optional at the API boundary; the
 *  repository normalizes and falls back to the template heading until
 *  first saved. */
export interface HistorySectionContent {
  heading: Record<Locale, string>;
}

/** One of the later home sections' heading parts (backend
 *  `section_headings` setting — chrome copy only). */
export interface SectionHeadingPart {
  heading: Record<Locale, string>;
}

/** Institutions part also owns the aggregate figures strip. */
export interface InstitutionsSectionPart extends SectionHeadingPart {
  stripStats: HeroStat[];
}

/** Consolidated section-headings document (institutions, activities,
 *  gallery, notices, tools). Optional at the API boundary; the
 *  repository normalizes and falls back to template defaults. */
export interface SectionHeadingsContent {
  institutions: InstitutionsSectionPart;
  activities: SectionHeadingPart;
  gallery: SectionHeadingPart;
  notices: SectionHeadingPart;
  tools: SectionHeadingPart;
}

/** Membership section document (backend `membership_section`
 *  setting) — the editorial column beside the registration form. */
export interface MembershipSectionContent {
  heading: Record<Locale, string>;
  intro: Record<Locale, string>;
  duties: Array<Record<Locale, string>>;
  quotes: Array<{ text: Record<Locale, string>; author: Record<Locale, string> }>;
  chips: Array<Record<Locale, string>>;
  freeNote: Record<Locale, string>;
}

/** Contact section document (backend `contact_section` setting) —
 *  travel steps and etiquette. Address/phones/hours live in the
 *  contact_info composite, not here. */
export interface ContactSectionContent {
  heading: Record<Locale, string>;
  road: Array<Record<Locale, string>>;
  rail: Array<Record<Locale, string>>;
  etiquette: Array<Record<Locale, string>>;
}

/** Synth preset key — the no-recording fallback for gallery audio
 *  tracks (the WebAudio configs stay code-side in the player). */
export type GallerySynthKey = 'muraqaba' | 'khwajegan' | 'noor';

/** One book card in the gallery media doc (backend `gallery_media`
 *  setting). Covers are procedural art from title+year — no images. */
export interface GalleryBook {
  title: Record<Locale, string>;
  author: Record<Locale, string>;
  year: string;
  pages: number;
  /** Reading-excerpt pages: arrays of paragraphs per locale. */
  excerpts: Array<{ bn: string[]; en: string[] }>;
}

/** One audio track in the gallery media doc. */
export interface GalleryAudioTrack {
  title: Record<Locale, string>;
  desc: Record<Locale, string>;
  /** Real recording (media-asset file URL); absent → synth fallback. */
  fileUrl?: string;
  synth: GallerySynthKey;
}

/** Gallery books & audio document (backend `gallery_media` setting).
 *  Optional at the API boundary; the repository normalizes and falls
 *  back to the template defaults until first saved. */
export interface GalleryMediaContent {
  booksTab: Record<Locale, string>;
  audioTab: Record<Locale, string>;
  books: GalleryBook[];
  tracks: GalleryAudioTrack[];
}

/** Mahfil section document (backend `mahfil_section` setting — the
 *  section copy: heading, "next major gathering" chip and the four
 *  button labels). Optional at the API boundary; the repository
 *  normalizes and falls back to the template defaults until saved. */
export interface MahfilSectionContent {
  heading: Record<Locale, string>;
  /** Chip above the next-major-gathering title. */
  nextChip: Record<Locale, string>;
  /** Hero tile: digital guest pass button. */
  passButton: Record<Locale, string>;
  /** Hero tile: booking request button. */
  bookButton: Record<Locale, string>;
  /** Event card: guest pass button. */
  cardPassButton: Record<Locale, string>;
  /** Event card: booking button. */
  cardBookButton: Record<Locale, string>;
}

export interface HistoryEntry {
  id: string;
  /** API row id (typed rows only) — admin PATCH/DELETE sync. */
  pk?: number;
  /** Era or year label — only real dates are published (final plan §5.3). */
  dateLabel: Record<Locale, string>;
  title: Record<Locale, string>;
  body: Record<Locale, string>;
  /** MediaAsset id for the API `image` field (admin writes). */
  imageId?: number;
  /** Timeline card image (API media asset). */
  imageUrl?: string;
  /** Entry awaiting Darbar confirmation — render VerifyTag. */
  verify?: boolean;
}

/** Home hero document (backend `hero_content` setting). Every field is
 *  optional at the API boundary (empty DB returns {}); the repository
 *  normalizes to this full shape with empty strings/lists. */
export interface HeroContent {
  badges: {
    location?: Record<Locale, string>;
    established?: Record<Locale, string>;
  };
  title: Record<Locale, string>;
  /** Gold-gradient second half of the H1. */
  titleAccent: Record<Locale, string>;
  subtitle: Record<Locale, string>;
  ctas: HeroCta[];
  stats: HeroStat[];
  routine: {
    title: Record<Locale, string>;
    note: Record<Locale, string>;
    items: HeroRoutineItem[];
  };
  quotes: HeroQuote[];
}

export interface HeroCta {
  label: Record<Locale, string>;
  /** Internal path only — must be one of HERO_CTA_HREFS. */
  href: string;
  primary?: boolean;
}

export interface HeroStat {
  value: number;
  suffix?: string;
  label: Record<Locale, string>;
}

export interface HeroRoutineItem {
  /** 24h "HH:MM" — drives active/next highlighting and the default
   *  localized time label when timeLabel is absent. */
  time: string;
  name: Record<Locale, string>;
  desc: Record<Locale, string>;
  /** Optional display override (e.g. "আসর বাদ ৪:৩০"). */
  timeLabel?: Record<Locale, string>;
}

export interface HeroQuote {
  text: Record<Locale, string>;
  author: Record<Locale, string>;
}

/** Fixed dropdown of internal hrefs a hero CTA may point to (admin +
 *  repository normalization share this allowlist). */
export const HERO_CTA_HREFS = [
  '/donate',
  '/mahfil',
  '/mahfil/book',
  '/tools',
  '/membership',
  '/gallery',
  '/notices',
  '/institutions',
  '/activities',
  '/contact',
  '/about',
] as const;

export interface ContactInfo {
  address: Record<Locale, string>;
  phones: string[];
  phonesNeedVerification: boolean;
  email: Record<Locale, string>;
  officeHours: Record<Locale, string>;
  officeHoursNeedVerification: boolean;
  /** Query for the "open in maps" link (static map, no iframe — D9). */
  mapQuery: string;
}
