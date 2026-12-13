import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import { activitiesRepository } from '@/features/activities/repository';
import { contentRepository } from '@/features/content/repository';
import { galleryRepository } from '@/features/gallery/repository';
import { institutionRepository } from '@/features/institutions/repository';

/**
 * Sitemap (final plan §9): both locales with hreflang alternates.
 * Login/account/admin are intentionally excluded (private, noindex).
 */
const STATIC_PATHS = [
  '/',
  '/about',
  '/history',
  '/mahfil',
  '/donate',
  '/institutions',
  '/activities',
  '/gallery',
  '/notices',
  '/membership',
  '/contact',
  '/tools',
  '/tools/prayer-times',
  '/tools/hijri',
  '/tools/qibla',
  '/tools/zakat',
  '/tools/tasbih',
  '/tools/duas',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const [institutions, notices, albums, safars] = await Promise.all([
    institutionRepository.list(),
    contentRepository.notices.list(),
    galleryRepository.albums(),
    activitiesRepository.safars(),
  ]);

  const dynamicPaths = [
    ...institutions.map((i) => `/institutions/${i.slug}`),
    ...notices.map((n) => `/notices/${n.slug}`),
    ...albums.map((a) => `/gallery/${a.id}`),
    ...safars.map((s) => `/activities/safar/${s.slug}`),
  ];

  const localized = (path: string) =>
    routing.locales.map((locale) => ({
      locale,
      url: locale === 'bn' ? `${base}${path}` : `${base}/en${path}`,
    }));

  const entry = (path: string): MetadataRoute.Sitemap[number] => {
    const alternates = Object.fromEntries(
      localized(path).map(({ locale, url }) => [locale, url]),
    );
    return {
      url: localized(path)[0].url,
      lastModified: new Date(),
      alternates: { languages: alternates },
    };
  };

  return [...STATIC_PATHS, ...dynamicPaths].map(entry);
}
