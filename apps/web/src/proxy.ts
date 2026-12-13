import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE } from './features/donor-area/session';
import { routing } from './i18n/routing';

// Next.js 16 renamed Middleware to Proxy. Locale routing (bn default,
// unprefixed; en prefixed) is handled here, once, for all pages.
const intlMiddleware = createMiddleware(routing);

export function proxy(request: NextRequest) {
  // Donor-area gate (mock phase): redirect BEFORE any account page
  // renders, so unauthenticated responses never contain account data.
  // Real auth enforcement is backend-side in phase 3.
  const { pathname } = request.nextUrl;
  const withoutLocale = pathname.replace(/^\/(en|bn)(?=\/|$)/, '');
  if (
    (withoutLocale === '/account' || withoutLocale.startsWith('/account/')) &&
    !request.cookies.has(SESSION_COOKIE)
  ) {
    const loginPath = pathname.startsWith('/en/') ? '/en/login' : '/login';
    return NextResponse.redirect(new URL(loginPath, request.url));
  }
  return intlMiddleware(request);
}

export const config = {
  // Skip API routes, Next internals, and files with extensions (static assets).
  matcher: '/((?!api|trpc|_next|_vercel|opengraph-image|.*\\..*).*)',
};
