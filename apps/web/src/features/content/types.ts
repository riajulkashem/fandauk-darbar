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
  name: Record<Locale, string>;
  role: Record<Locale, string>;
  /** Name/title/photo awaiting Darbar confirmation — render VerifyTag. */
  verify: boolean;
  photoUrl?: string;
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

export interface HistoryEntry {
  id: string;
  /** Era or year label — only real dates are published (final plan §5.3). */
  dateLabel: Record<Locale, string>;
  title: Record<Locale, string>;
  body: Record<Locale, string>;
  /** Entry awaiting Darbar confirmation — render VerifyTag. */
  verify?: boolean;
}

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
