import type { Metadata } from 'next';
import type { Locale } from '@/i18n/routing';
import { routing } from '@/i18n/routing';
import { pickLocalized } from '@/lib/utils';

const SITE_NAME: Record<Locale, string> = {
  bn: 'ফান্দাউক দরবার শরীফ',
  en: 'Fandauk Darbar Sharif',
};

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** First ~160 chars of (localized) body text — meta description fallback. */
export function excerptFromBody(
  body: Record<Locale, string>,
  locale: Locale,
): string {
  const text = stripHtml(pickLocalized(body, locale));
  return text.length > 160 ? `${text.slice(0, 157).trimEnd()}…` : text;
}

export interface PageSeoInput {
  locale: Locale;
  /** Path without locale prefix, e.g. `/notices/abc`. */
  path: string;
  title?: string;
  description?: string;
  image?: string | null;
  type?: 'article' | 'website';
  publishedTime?: string;
  modifiedTime?: string;
}

/** Per-route metadata: localized title/description/OG + hreflang alternates. */
export function buildMetadata(input: PageSeoInput): Metadata {
  const { locale, path } = input;
  const siteName = SITE_NAME[locale];
  const title = input.title ? `${input.title} — ${siteName}` : siteName;
  const description = input.description || undefined;
  const image = input.image || '/og.png';
  const otherLocale = locale === 'bn' ? 'en' : 'bn';
  const localizedPath = (loc: Locale) =>
    loc === 'bn' ? path : `/${loc}${path}`;

  return {
    title,
    description,
    alternates: {
      canonical: localizedPath(locale),
      languages: {
        bn: localizedPath('bn'),
        en: localizedPath('en'),
        'x-default': localizedPath(routing.defaultLocale),
      },
    },
    openGraph: {
      title,
      description,
      type: input.type ?? 'website',
      siteName,
      locale: locale === 'bn' ? 'bn_BD' : 'en_US',
      alternateLocale: [otherLocale === 'bn' ? 'bn_BD' : 'en_US'],
      url: localizedPath(locale),
      images: [{ url: image, alt: title }],
      ...(input.publishedTime
        ? { publishedTime: input.publishedTime }
        : {}),
      ...(input.modifiedTime ? { modifiedTime: input.modifiedTime } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  };
}

/** Resolve title/description/image from editorial SEO fields + fallbacks. */
export function editorialMetadata(args: {
  locale: Locale;
  path: string;
  title: Record<string, string>;
  body?: Record<Locale, string>;
  excerpt?: Record<Locale, string>;
  seoTitle?: Record<Locale, string>;
  seoDescription?: Record<Locale, string>;
  coverImageUrl?: string;
  seoImageUrl?: string;
  type?: 'article' | 'website';
  publishedAt?: string;
  updatedAt?: string;
}): Metadata {
  const { locale } = args;
  const pick = (v?: Record<Locale, string>) =>
    v ? pickLocalized(v as Record<Locale, string>, locale) : '';
  const seoTitle = pick(args.seoTitle);
  const title = seoTitle || pick(args.title);
  const description =
    pick(args.seoDescription) ||
    pick(args.excerpt) ||
    (args.body ? excerptFromBody(args.body, locale) : '');
  return buildMetadata({
    locale,
    path: args.path,
    title: title || undefined,
    description: description || undefined,
    image: args.seoImageUrl || args.coverImageUrl || null,
    type: args.type,
    publishedTime: args.publishedAt,
    modifiedTime: args.updatedAt,
  });
}
