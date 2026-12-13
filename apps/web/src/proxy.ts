import createMiddleware from 'next-intl/middleware';
import type { NextRequest } from 'next/server';
import { routing } from './i18n/routing';

// Next.js 16 renamed Middleware to Proxy. Locale routing (bn default,
// unprefixed; en prefixed) is handled here, once, for all pages.
const intlMiddleware = createMiddleware(routing);

export function proxy(request: NextRequest) {
  return intlMiddleware(request);
}

export const config = {
  // Skip API routes, Next internals, and files with extensions (static assets).
  matcher: '/((?!api|trpc|_next|_vercel|.*\\..*).*)',
};
