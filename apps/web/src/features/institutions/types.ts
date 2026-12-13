import type { Locale } from '@/i18n/routing';

export interface Institution {
  slug: string;
  name: Record<Locale, string>;
  summary: Record<Locale, string>;
  /** Longer overview paragraphs for the detail page. */
  details: Record<Locale, string>[];
}
