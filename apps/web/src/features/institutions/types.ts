import type { Locale } from '@/i18n/routing';

export interface Institution {
  slug: string;
  /** API mode: backend primary key (notice institution FK). */
  pk?: number;
  name: Record<Locale, string>;
  summary: Record<Locale, string>;
  /** Longer overview paragraphs for the detail page. */
  details: Record<Locale, string>[];
  /** One-line history reference (final plan §5.3/§5.7). */
  historyLine: Record<Locale, string>;
  /** Class/section labels; unconfirmed lists render behind VerifyTag. */
  classesList: Record<Locale, string>[];
  classesVerify: boolean;
  contactNote: Record<Locale, string>;
  /** Typed fields (API Phase 2). */
  coverImageUrl?: string;
  logoUrl?: string;
  address?: Record<Locale, string>;
  contactPhone?: string;
  contactEmail?: string;
  establishedYear?: number;
  studentsCount?: number;
  mapQuery?: string;
}
