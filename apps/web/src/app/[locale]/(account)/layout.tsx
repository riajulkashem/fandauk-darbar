import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { Locale } from '@/i18n/routing';
import { SESSION_COOKIE } from '@/features/donor-area/session';
import {
  ADMIN_ROLE_COOKIE,
  dashboardPathForStoredRole,
} from '@/features/admin/access';
import { withLocale } from '@/lib/utils';
import { SiteShell } from '@/components/layout/site-shell';
import { AccountGuard } from '@/features/donor-area/components/account-guard';

/** Donor area is private: never indexed (final plan §5.14/§9). */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AccountLayout({
  children,
  params,
}: LayoutProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  // Server-side guard: no mock-session cookie → no account HTML at all.
  // (Phase 3 replaces this with real auth; the cookie is set by login.)
  const cookieStore = await cookies();
  if (!cookieStore.has(SESSION_COOKIE)) {
    redirect(withLocale(locale, '/login'));
  }
  // Staff roles belong on the admin dashboard, not the donor area.
  if (
    dashboardPathForStoredRole(cookieStore.get(ADMIN_ROLE_COOKIE)?.value) ===
    '/admin'
  ) {
    redirect(withLocale(locale, '/admin'));
  }
  return (
    <SiteShell locale={locale}>
      <AccountGuard>{children}</AccountGuard>
    </SiteShell>
  );
}
