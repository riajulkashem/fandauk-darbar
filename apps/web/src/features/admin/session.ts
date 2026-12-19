import { cache } from 'react';
import { cookies } from 'next/headers';
import { API_ENABLED, apiJson } from '@/lib/api';
import { ADMIN_ROLES, ADMIN_ROLE_COOKIE, parseAdminRole } from './access';
import type { AdminRole } from './types';

/**
 * Current admin identity (server-only). Mock mode: the demo role cookie.
 * API mode: the verified session profile from /auth/me/ wins over the
 * client-set cookie role; the cookie is only a fallback when the profile
 * request fails (backend permission classes still enforce every query).
 */
export { ADMIN_ROLE_COOKIE };

export interface CurrentAdminUser {
  role: AdminRole;
  name: { bn: string; en: string } | null;
  email: string | null;
}

interface ApiMe {
  email: string;
  role: string;
  profile?: { name_bn?: string; name_en?: string } | null;
}

export const getCurrentAdminUser = cache(
  async (): Promise<CurrentAdminUser> => {
    const store = await cookies();
    const cookieRole = parseAdminRole(store.get(ADMIN_ROLE_COOKIE)?.value);
    if (API_ENABLED) {
      try {
        const me = await apiJson<ApiMe>('/api/v1/auth/me/');
        if ((ADMIN_ROLES as string[]).includes(me.role)) {
          const nameBn = me.profile?.name_bn?.trim();
          const nameEn = me.profile?.name_en?.trim();
          return {
            role: me.role as AdminRole,
            name:
              nameBn || nameEn
                ? { bn: nameBn || nameEn || '', en: nameEn || nameBn || '' }
                : null,
            email: me.email || null,
          };
        }
      } catch {
        // fall through to the cookie role below
      }
    }
    return { role: cookieRole, name: null, email: null };
  },
);

export async function getCurrentAdminRole(): Promise<AdminRole> {
  return (await getCurrentAdminUser()).role;
}
