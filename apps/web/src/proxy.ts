import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { API_ENABLED, API_TOKEN_COOKIE } from './lib/api';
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
  const isPrivateArea =
    withoutLocale === '/account' ||
    withoutLocale.startsWith('/account/') ||
    withoutLocale === '/admin' ||
    withoutLocale.startsWith('/admin/');
  // API mode: the gate is the real httpOnly API token cookie — a
  // leftover mock-session cookie from before the mode switch must
  // NOT pass (it would render pages whose SSR API calls 403).
  const gateCookie = API_ENABLED ? API_TOKEN_COOKIE : SESSION_COOKIE;
  if (isPrivateArea && !request.cookies.has(gateCookie)) {
    const loginPath = pathname.startsWith('/en/') ? '/en/login' : '/login';
    return NextResponse.redirect(new URL(loginPath, request.url));
  }
  return intlMiddleware(request);
}

export const config = {
  // Skip API routes, Next internals, and files with extensions (static assets).
  matcher: '/((?!api|trpc|_next|_vercel|opengraph-image|.*\\..*).*)',
};
