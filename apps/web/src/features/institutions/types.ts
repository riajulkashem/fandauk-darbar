import type { Locale } from '@/i18n/routing';

export interface Institution {
  slug: string;
  name: Record<Locale, string>;
  summary: Record<Locale, string>;
}
