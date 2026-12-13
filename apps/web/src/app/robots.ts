import type { MetadataRoute } from 'next';

/** Robots (final plan §9): public site open; private areas disallowed. */
export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/login',
        '/account',
        '/admin',
        '/en/login',
        '/en/account',
        '/en/admin',
      ],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
