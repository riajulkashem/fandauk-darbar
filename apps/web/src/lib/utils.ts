import type { Locale } from '@/i18n/routing';

export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(' ');
}

/** Pick the active-language variant of bilingual sample/CMS content. */
export function pickLocalized(
  value: Record<Locale, string>,
  locale: Locale,
): string {
  return value[locale];
}

/** Prefix a path with the locale when needed (bn is unprefixed, en is /en). */
export function withLocale(locale: Locale, path: string): string {
  if (locale === 'bn') return path;
  return path === '/' ? '/en' : `/en${path}`;
}
