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
import {
  AdminNav,
  type AdminNavGroup,
  type AdminNavItem,
} from '@/features/admin/components/admin-nav';
import { DemoLogoutButton } from '@/features/admin/components/role-switcher';
import { TopBar } from '@/features/admin/components/top-bar';
import { adminRepository } from '@/features/admin/repository';
import { getCurrentAdminRole } from '@/features/admin/session';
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
  { key: 'system', modules: ['users', 'settings', 'audit'] },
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
  const role = await getCurrentAdminRole();
  const t = await getTranslations({ locale, namespace: 'admin' });
  const site = await getTranslations({ locale, namespace: 'site' });
  const me = DEMO_STAFF_BY_ROLE[role];
  const meName = pickLocalized(me.name, locale);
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

  const pendingCount = d.pendingDonations + d.pendingInbox + d.pendingBookings;
  const bellHref = withLocale(
    locale,
    role === 'content_editor' || role === 'super_admin'
      ? '/admin/inbox'
      : role === 'accountant'
        ? '/admin/donations'
        : '/admin',
  );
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
            <p className="truncate text-[10.5px] font-bold tracking-[0.16em] text-[#d4af37] uppercase">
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
            <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-[#d4af37] text-[13px] font-bold text-[#1a1208]">
              {initials}
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[13px] font-semibold text-white">{meName}</p>
              <p className="truncate text-[11px] text-white/55">{me.email}</p>
            </div>
            <DemoLogoutButton label={t('logoutDemo')} />
          </div>
          <span className="mt-3 inline-flex rounded-md bg-white/10 px-2 py-1 text-[11px] font-bold text-white">
            {t(`roles.${role}`)}
          </span>
          <p className="mt-2 text-[11.5px] leading-5 text-white/50">
            {t(`roleSummaries.${role}`)}
          </p>
        </div>
      </aside>

      {/* Main column, offset by the fixed sidebar width */}
      <div className="flex min-h-screen flex-col lg:pl-[260px]">
        {/* Demo strip (scrolls away; topbar sticks below it) */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[#ecd28a] bg-[#fdf0c5] px-4 py-2 sm:px-6">
          <span className="chip cat-gold !border-[#ecd9a0]">{t('demoBadge')}</span>
          <p className="text-[12px] font-semibold text-[#7a5c14]">{t('demoNote')}</p>
          <Link
            href={withLocale(locale, '/')}
            className="ml-auto inline-flex items-center gap-1.5 text-[12px] font-bold text-[#7a5c14] hover:underline"
          >
            <TplIcon name="homeI" size={14} />
            {t('viewPublicSite')}
          </Link>
        </div>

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
              {site('name')} · {t('title')}
            </span>
            <span>
              {t('footerNote')} · {t(`roles.${role}`)} · {formatNumber(locale, 2026)}
            </span>
          </footer>
        </main>
      </div>
      <ToastRoot />
    </div>
  );
}
