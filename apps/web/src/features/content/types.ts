import type { Locale } from '@/i18n/routing';

export type NoticeCategory = 'mahfil' | 'madrasa' | 'meeting' | 'general';

/** A CMS page (Page model) served at /{slug} — published only. */
export interface CmsPage {
  slug: string;
  title: Record<Locale, string>;
  /** Rich-text HTML (sanitized server-side) or legacy plain text. */
  body: Record<Locale, string>;
  status: 'published' | 'draft';
  updatedAt?: string;
}

export interface Notice {
  id: string;
  slug: string;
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
}

export interface LeadershipEntry {
  name: Record<Locale, string>;
  role: Record<Locale, string>;
  /** Name/title/photo awaiting Darbar confirmation — render VerifyTag. */
  verify: boolean;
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
