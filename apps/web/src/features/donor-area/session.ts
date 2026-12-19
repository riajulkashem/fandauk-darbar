import {
  ADMIN_ROLE_COOKIE,
  ROLE_STORAGE_KEY,
} from '@/features/admin/access';
import { API_ENABLED, API_TOKEN_KEY, apiFetch } from '@/lib/api';

/**
 * Session storage keys. The cookie gates the server layouts; the
 * localStorage entry carries donor detail client-side. In API mode the
 * real credential is the DRF token (localStorage + httpOnly cookie).
 */
export const SESSION_KEY = 'darbar-mock-session';
export const SESSION_COOKIE = 'darbar-mock-session-cookie';

/** Remove every client-side trace of the signed-in session. */
export function clearSessionStorage() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(API_TOKEN_KEY);
    localStorage.removeItem(ROLE_STORAGE_KEY);
    localStorage.removeItem('fds-email');
    localStorage.removeItem('fds-login');
  } catch {
    // storage unavailable — cookie expiry below still signs out server-side
  }
  document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0; samesite=lax`;
  document.cookie = `${ADMIN_ROLE_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

/**
 * The one logout used by every surface: in API mode delete the server
 * token first (best-effort), then clear all client stores. Callers
 * navigate to a public page afterwards.
 */
export async function logoutSession() {
  if (API_ENABLED && typeof window !== 'undefined') {
    try {
      await apiFetch('/api/v1/auth/logout/', {
        method: 'POST',
        body: '{}',
        headers: { 'Content-Type': 'application/json' },
      });
    } catch {
      // best-effort — local cleanup below still proceeds
    }
  }
  clearSessionStorage();
}
