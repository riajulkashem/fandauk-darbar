import type { Locale } from '@/i18n/routing';

export interface Notice {
  id: string;
  title: Record<Locale, string>;
  body: Record<Locale, string>;
  dateLabel: Record<Locale, string>;
  pinned?: boolean;
}
