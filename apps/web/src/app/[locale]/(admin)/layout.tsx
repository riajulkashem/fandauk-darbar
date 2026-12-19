import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ToastRoot } from '@/components/template/primitives';
import { TplIcon } from '@/components/template/tpl-icon';
import {
  DEMO_STAFF_BY_ROLE,
  visibleModules,
} from '@/features/admin/access';
import { SESSION_COOKIE } from '@/features/donor-area/session';
import {
  AdminNav,
  type AdminNavGroup,
  type AdminNavItem,
} from '@/features/admin/components/admin-nav';
import { DemoLogoutButton } from '@/features/admin/components/role-switcher';
import { TopBar } from '@/features/admin/components/top-bar';
import { adminRepository } from '@/features/admin/repository';
import { API_ENABLED, API_TOKEN_COOKIE } from '@/lib/api';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { canViewFinance } from '@/features/admin/access';
import { getCurrentAdminUser } from '@/features/admin/session';
import type { AdminModule } from '@/features/admin/types';
import type { Locale } from '@/i18n/routing';
import { formatNumber } from '@/lib/format';
import { pickLocalized, withLocale } from '@/lib/utils';

/** Admin panel is private: never indexed. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

const MODULE_ICONS: Record<AdminModule, string> = {
  dashboard: 'homeI',
  accounts: 'calc',
  donations: 'heart',
  mahfil: 'cal',
  members: 'users',
  safar: 'road',
  activities: 'leaf',
  institutions: 'book',
  content: 'file',
  inbox: 'mail',
  messages: 'send',
  users: 'user',
  settings: 'reset',
  audit: 'eye',
  profile: 'user',
};

const MODULE_PATHS: Record<AdminModule, string> = {
  dashboard: '/admin',
  accounts: '/admin/accounts',
  donations: '/admin/donations',
  mahfil: '/admin/mahfil',
  members: '/admin/members',
  safar: '/admin/safar',
  activities: '/admin/activities',
  institutions: '/admin/institutions',
  content: '/admin/content',
  inbox: '/admin/inbox',
  messages: '/admin/messages',
  users: '/admin/users',
  settings: '/admin/settings',
  audit: '/admin/audit',
  profile: '/admin/profile',
};

const GROUP_MODULES: Array<{ key: string; modules: AdminModule[] }> = [
  { key: 'overview', modules: ['dashboard'] },
  {
    key: 'management',
    modules: [
      'accounts',
      'donations',
      'mahfil',
      'members',
      'safar',
      'activities',
      'institutions',
    ],
  },
  { key: 'communication', modules: ['content', 'inbox', 'messages'] },
  { key: 'system', modules: ['users', 'settings', 'audit', 'profile'] },
];

/**
 * Traditional admin shell: a FIXED full-height sidebar (logo pinned at
 * top, nav scrolls independently in the middle, user block pinned at the
 * bottom — the page body scrolls, the sidebar never moves) beside a
 * main column offset by the sidebar width: demo strip, sticky white
 * topbar (breadcrumb, module search, role switcher, notifications,
 * language, avatar) and flat light content. Public-site glass/aurora
 * does not apply here (see .admin-root skin).
 */
export default async function AdminLayout({
  children,
  params,
}: LayoutProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  // Server guard: no session → login; donors belong in /account.
  // API mode: require the real API token cookie (a stale mock-session
  // cookie from before the mode switch must bounce to /login, where
  // the form clears it and performs a real API login).
  const cookieStore = await cookies();
  if (API_ENABLED) {
    if (!cookieStore.has(API_TOKEN_COOKIE)) {
      redirect(withLocale(locale, '/login'));
    }
  } else if (!cookieStore.has(SESSION_COOKIE)) {
    redirect(withLocale(locale, '/login'));
  }
  const meUser = await getCurrentAdminUser();
  // API mode with a token cookie whose /auth/me/ fails (expired or
  // deleted token) → back to login instead of mock-fallback data.
  if (API_ENABLED && !meUser.email) {
    redirect(withLocale(locale, '/login'));
  }
  const role = meUser.role;
  if (role === 'donor_member') {
    redirect(withLocale(locale, '/account'));
  }
  const t = await getTranslations({ locale, namespace: 'admin' });
  const site = await getTranslations({ locale, namespace: 'site' });
  const me = DEMO_STAFF_BY_ROLE[role];
  // Demo identities are mock-mode only — never label a real API user
  // with the demo staff name/email when /auth/me/ has no profile.
  const meName = meUser.name
    ? pickLocalized(meUser.name, locale)
    : !API_ENABLED
      ? pickLocalized(me.name, locale)
      : (meUser.email ?? '');
  const meEmail = meUser.email ?? (!API_ENABLED ? me.email : '');
  const d = await adminRepository.dashboard(role);

  const badgeFor = (mod: AdminModule): number | undefined => {
    if (mod === 'donations' && d.pendingDonations > 0) return d.pendingDonations;
    if (mod === 'inbox' && d.pendingInbox > 0) return d.pendingInbox;
    if (mod === 'mahfil' && d.pendingBookings > 0) return d.pendingBookings;
    return undefined;
  };

  const visible = new Set<AdminModule>(visibleModules(role));
  const groups: AdminNavGroup[] = GROUP_MODULES.map((g) => ({
    label: t(`navGroups.${g.key}`),
    items: g.modules
      .filter((m) => visible.has(m))
      .map(
        (mod): AdminNavItem => ({
          module: mod,
          href: withLocale(locale, MODULE_PATHS[mod]),
          label: t(`nav.${mod}`),
          icon: MODULE_ICONS[mod],
          badge: badgeFor(mod),
        }),
      ),
  })).filter((g) => g.items.length > 0);
  const flatItems = groups.flatMap((g) => g.items);

  // Bell badge counts only queues this role can open; destination is the
  // largest such queue.
  const queues: Array<{ path: string; count: number }> = [];
  if (canViewFinance(role)) queues.push({ path: '/admin/donations', count: d.pendingDonations });
  if (visible.has('inbox')) queues.push({ path: '/admin/inbox', count: d.pendingInbox });
  if (visible.has('mahfil')) queues.push({ path: '/admin/mahfil', count: d.pendingBookings });
  const pendingCount = queues.reduce((s, q) => s + q.count, 0);
  const bellTarget = queues.sort((a, b) => b.count - a.count)[0];
  const bellHref = withLocale(locale, bellTarget?.path ?? '/admin');
  const initials = meName
    .split(/[\s.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <div className="admin-root">
      {/* Fixed sidebar (desktop): never scrolls with the page body;
          only the nav middle section scrolls, header/footer pinned. */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[260px] flex-col bg-[var(--adm-sidebar)] lg:flex">
        <div className="flex flex-none items-center gap-3 border-b border-white/10 px-5 py-4">
          <Image
            src="/logo-mark.png"
            alt=""
            width={36}
            height={36}
            className="rounded-lg bg-white/10 p-0.5"
          />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[11px] font-bold text-[#d4af37]">
              {site('name')}
            </p>
            <p className="truncate text-[15px] font-bold text-white">{t('title')}</p>
          </div>
        </div>

        <div className="adm-scroll min-h-0 flex-1 overflow-y-auto px-3 py-4">
          <AdminNav groups={groups} orientation="vertical" />
        </div>

        <div className="flex-none border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <Link
              href={withLocale(locale, '/admin/profile')}
              className="flex min-w-0 flex-1 items-center gap-3"
              title={t('nav.profile')}
            >
              <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-[#d4af37] text-[13px] font-bold text-[#1a1208]">
                {initials}
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-[13px] font-semibold text-white">{meName}</span>
                <span className="block truncate text-[11px] text-white/55">{meEmail}</span>
              </span>
            </Link>
            <DemoLogoutButton label={t('logoutDemo')} />
          </div>
          <span className="mt-3 inline-flex rounded-md bg-white/10 px-2 py-1 text-[11px] font-bold text-white">
            {t(`roles.${role}`)}
          </span>
        </div>
      </aside>

      {/* Main column, offset by the fixed sidebar width */}
      <div className="flex min-h-screen flex-col lg:pl-[260px]">
        {/* Demo strip (mock mode only; scrolls away, topbar sticks below it) */}
        {!API_ENABLED ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[#ecd28a] bg-[#fdf0c5] px-4 py-2 sm:px-6">
            <span className="chip cat-gold !border-[#ecd9a0]">{t('demoBadge')}</span>
            <Link
              href={withLocale(locale, '/')}
              className="ml-auto inline-flex items-center gap-1.5 text-[12px] font-bold text-[#7a5c14] hover:underline"
            >
              <TplIcon name="homeI" size={14} />
              {t('viewPublicSite')}
            </Link>
          </div>
        ) : null}

        <TopBar
          locale={locale}
          role={role}
          groups={groups}
          items={flatItems}
          meName={meName}
          meInitials={initials}
          roleLabel={t(`roles.${role}`)}
          pendingCount={pendingCount}
          bellHref={bellHref}
          siteName={site('name')}
        />
        <AdminNav groups={groups} orientation="horizontal" />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
          <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--adm-line)] pt-4 text-[12px]" style={{ color: 'var(--adm-mute)' }}>
            <span>
              {site('name')}, {t('title')}
            </span>
            <span>
              {!API_ENABLED ? `${t('footerNote')}, ` : ''}
              {t(`roles.${role}`)}, {formatNumber(locale, 2026)}
            </span>
          </footer>
        </main>
      </div>
      <ToastRoot />
    </div>
  );
}
