import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import { activitiesRepository } from '@/features/activities/repository';
import { contentRepository } from '@/features/content/repository';
import { galleryRepository } from '@/features/gallery/repository';
import { institutionRepository } from '@/features/institutions/repository';

/**
 * Sitemap (final plan §9): both locales with hreflang alternates.
 * Login/account/admin are intentionally excluded (private, noindex).
 * Dynamic editorial routes (CMS pages, notices, blog) carry their real
 * last-modified dates; static paths omit lastModified rather than
 * claiming a change date of "right now" on every crawl.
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
  '/blog',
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

function toDate(value?: string): Date | undefined {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const [institutions, notices, albums, safars, pages, posts] =
    await Promise.all([
      institutionRepository.list(),
      contentRepository.notices.list(),
      galleryRepository.albums(),
      activitiesRepository.safars(),
      contentRepository.pages(),
      contentRepository.articles.list('blog'),
    ]);

  // CMS pages share the /{slug} space with static routes — static wins,
  // so exclude any slug that collides with a built-in path.
  const staticSlugs = new Set(
    STATIC_PATHS.map((p) => p.slice(1)).filter(Boolean),
  );
  const dynamicEntries: Array<{ path: string; lastModified?: Date }> = [
    ...institutions.map((i) => ({ path: `/institutions/${i.slug}` })),
    ...notices.map((n) => ({
      path: `/notices/${n.slug}`,
      lastModified: toDate(n.publishedAt ?? n.dateISO),
    })),
    ...posts.map((p) => ({
      path: `/blog/${p.slug}`,
      lastModified: toDate(p.publishedAt ?? p.dateISO),
    })),
    ...pages
      .filter((p) => !staticSlugs.has(p.slug))
      .map((p) => ({
        path: `/${p.slug}`,
        lastModified: toDate(p.updatedAt ?? p.publishedAt),
      })),
    ...albums.map((a) => ({ path: `/gallery/${a.id}` })),
    ...safars.map((s) => ({ path: `/activities/safar/${s.slug}` })),
  ];

  const localized = (path: string) =>
    routing.locales.map((locale) => ({
      locale,
      url: locale === 'bn' ? `${base}${path}` : `${base}/en${path}`,
    }));

  const entry = (
    path: string,
    lastModified?: Date,
  ): MetadataRoute.Sitemap[number] => {
    const alternates = Object.fromEntries(
      localized(path).map(({ locale, url }) => [locale, url]),
    );
    return {
      url: localized(path)[0].url,
      ...(lastModified ? { lastModified } : {}),
      alternates: { languages: alternates },
    };
  };

  return [
    ...STATIC_PATHS.map((path) => entry(path)),
    ...dynamicEntries.map((e) => entry(e.path, e.lastModified)),
  ];
}
