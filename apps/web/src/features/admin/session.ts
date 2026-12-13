import { cookies } from 'next/headers';
import { ADMIN_ROLE_COOKIE, parseAdminRole } from './access';
import type { AdminRole } from './types';

/**
 * Demo role cookie (UI phase). The role switcher sets it client-side;
 * server pages read it to scope demo data. Phase 3 replaces this with a
 * real authenticated session whose role is enforced by the backend.
 */
export { ADMIN_ROLE_COOKIE };

export async function getCurrentAdminRole(): Promise<AdminRole> {
  const store = await cookies();
  return parseAdminRole(store.get(ADMIN_ROLE_COOKIE)?.value);
}
