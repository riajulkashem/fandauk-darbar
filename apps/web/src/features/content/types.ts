import type { Locale } from '@/i18n/routing';

export interface Notice {
  id: string;
  title: Record<Locale, string>;
  body: Record<Locale, string>;
  dateLabel: Record<Locale, string>;
  pinned?: boolean;
  /** Institution slug this notice belongs to, when relevant. */
  institutionSlug?: string;
}

export interface ContentSection {
  heading: Record<Locale, string>;
  paragraphs: Record<Locale, string>[];
}

export interface AboutContent {
  intro: Record<Locale, string>[];
  sections: ContentSection[];
}

export interface HistoryEntry {
  id: string;
  /** Era or year label — only real dates are published ([VERIFY], plan §10). */
  dateLabel: Record<Locale, string>;
  title: Record<Locale, string>;
  body: Record<Locale, string>;
}

export interface ContactInfo {
  address: Record<Locale, string>;
  phones: string[];
  email: string;
  officeHours: Record<Locale, string>;
  /** OpenStreetMap/Google embed URL; null shows an honest placeholder (M2). */
  mapEmbedUrl: string | null;
}
