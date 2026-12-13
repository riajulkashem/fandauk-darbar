/**
 * Mock session storage keys (UI phase). The cookie is what the server
 * layout guard checks SSR-side; the localStorage entry carries donor
 * detail client-side. Phase 3 replaces both with a real auth session.
 */
export const SESSION_KEY = 'darbar-mock-session';
export const SESSION_COOKIE = 'darbar-mock-session-cookie';
