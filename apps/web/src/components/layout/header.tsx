'use client';

/**
 * Site header — template glass bar (docs/design/reference-template.html)
 * with a full navbar: every section is present, grouped under dropdown
 * sub-menus where they belong (About ▾ lineage/history, Welfare ▾
 * institutions/membership, Tools ▾ all six tools). Direct pills: Home,
 * Mahfil, Activities, Gallery, Notices, Contact. Account lives on the
 * user icon; Donate is the gold button. Mobile panel lists every route.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { Locale } from '@/i18n/routing';
import { SESSION_KEY } from '@/features/donor-area/session';
import {
  ROLE_STORAGE_KEY,
  dashboardPathForStoredRole,
} from '@/features/admin/access';
import { withLocale } from '@/lib/utils';
import { loc } from '@/lib/template';
import { TplIcon } from '../template/tpl-icon';
import { useTheme } from '../template/use-theme';

interface NavChild {
  key: string;
  path: string;
  label: { bn: string; en: string };
}

interface NavEntry {
  key: string;
  path: string;
  label: { bn: string; en: string };
  /** Route segments that light this pill up (merged categories). */
  matches: string[];
  children?: NavChild[];
  align?: 'right';
}

const NAV: NavEntry[] = [
  { key: 'home', path: '/', label: { bn: 'নীড়পাতা', en: 'Home' }, matches: ['home'] },
  {
    key: 'about',
    path: '/about',
    label: { bn: 'পরিচিতি', en: 'About' },
    matches: ['about', 'history'],
    children: [
      {
        key: 'about',
        path: '/about',
        label: { bn: 'সিলসিলা ও মাশায়েখ', en: 'Lineage & Mashayekh' },
      },
      {
        key: 'history',
        path: '/history',
        label: { bn: 'ইতিহাস ও ঐতিহ্য', en: 'History & Heritage' },
      },
    ],
  },
  {
    key: 'mahfil',
    path: '/mahfil',
    label: { bn: 'মাহফিল', en: 'Mahfil' },
    matches: ['mahfil'],
  },
  {
    key: 'activities',
    path: '/activities',
    label: { bn: 'কার্যক্রম', en: 'Activities' },
    matches: ['activities'],
  },
  {
    key: 'institutions',
    path: '/institutions',
    label: { bn: 'প্রতিষ্ঠান', en: 'Welfare' },
    matches: ['institutions', 'membership'],
    children: [
      {
        key: 'institutions',
        path: '/institutions',
        label: { bn: 'প্রতিষ্ঠানসমূহ', en: 'Institutions' },
      },
      {
        key: 'membership',
        path: '/membership',
        label: { bn: 'সদস্যপদ', en: 'Membership' },
      },
    ],
  },
  {
    key: 'gallery',
    path: '/gallery',
    label: { bn: 'গ্যালারি', en: 'Gallery' },
    matches: ['gallery'],
  },
  {
    key: 'notices',
    path: '/notices',
    label: { bn: 'নোটিশ', en: 'Notices' },
    matches: ['notices'],
  },
  {
    key: 'blog',
    path: '/blog',
    label: { bn: 'ব্লগ', en: 'Blog' },
    matches: ['blog'],
  },
  {
    key: 'tools',
    path: '/tools',
    label: { bn: 'টুলস', en: 'Tools' },
    matches: ['tools'],
    align: 'right',
    children: [
      {
        key: 'zakat',
        path: '/tools/zakat',
        label: { bn: 'যাকাত ক্যালকুলেটর', en: 'Zakat Calculator' },
      },
      {
        key: 'hijri',
        path: '/tools/hijri',
        label: { bn: 'হিজরি পঞ্জিকা', en: 'Hijri Calendar' },
      },
      {
        key: 'prayer-times',
        path: '/tools/prayer-times',
        label: { bn: 'নামাজের সময়', en: 'Prayer Times' },
      },
      {
        key: 'qibla',
        path: '/tools/qibla',
        label: { bn: 'কিবলা ফাইন্ডার', en: 'Qibla Finder' },
      },
      {
        key: 'tasbih',
        path: '/tools/tasbih',
        label: { bn: 'ডিজিটাল তসবিহ', en: 'Digital Tasbih' },
      },
      {
        key: 'duas',
        path: '/tools/duas',
        label: { bn: 'দুআ ও ওজিফা', en: 'Duas & Wazaif' },
      },
    ],
  },
  {
    key: 'contact',
    path: '/contact',
    label: { bn: 'যোগাযোগ', en: 'Contact' },
    matches: ['contact'],
  },
];

/** Every route, flattened for the mobile panel. */
const MOBILE_ALL: Array<[string, string, { bn: string; en: string }]> = [
  ['home', '/', { bn: 'নীড়পাতা', en: 'Home' }],
  ['about', '/about', { bn: 'সিলসিলা', en: 'Lineage' }],
  ['history', '/history', { bn: 'ইতিহাস', en: 'History' }],
  ['mahfil', '/mahfil', { bn: 'মাহফিল', en: 'Mahfil' }],
  ['activities', '/activities', { bn: 'কার্যক্রম ও সফর', en: 'Activities & Safar' }],
  ['institutions', '/institutions', { bn: 'প্রতিষ্ঠান', en: 'Institutions' }],
  ['membership', '/membership', { bn: 'সদস্যপদ', en: 'Membership' }],
  ['gallery', '/gallery', { bn: 'গ্যালারি', en: 'Gallery' }],
  ['notices', '/notices', { bn: 'নোটিশ ও সংবাদ', en: 'Notices & News' }],
  ['blog', '/blog', { bn: 'ব্লগ', en: 'Blog' }],
  ['tools', '/tools', { bn: 'ইসলামী টুলস', en: 'Islamic Tools' }],
  ['zakat', '/tools/zakat', { bn: 'যাকাত ক্যালকুলেটর', en: 'Zakat Calculator' }],
  ['hijri', '/tools/hijri', { bn: 'হিজরি পঞ্জিকা', en: 'Hijri Calendar' }],
  ['prayer-times', '/tools/prayer-times', { bn: 'নামাজের সময়', en: 'Prayer Times' }],
  ['qibla', '/tools/qibla', { bn: 'কিবলা ফাইন্ডার', en: 'Qibla Finder' }],
  ['tasbih', '/tools/tasbih', { bn: 'ডিজিটাল তসবিহ', en: 'Digital Tasbih' }],
  ['duas', '/tools/duas', { bn: 'দুআ ও ওজিফা', en: 'Duas & Wazaif' }],
  ['contact', '/contact', { bn: 'যোগাযোগ', en: 'Contact' }],
  ['donate', '/donate', { bn: 'দান করুন', en: 'Donate' }],
];

function routeKey(pathname: string): string {
  const clean = pathname.replace(/^\/en(?=\/|$)/, '') || '/';
  const seg = clean.split('/').filter(Boolean)[0];
  return seg ?? 'home';
}

export function Header({ locale }: { locale: Locale }) {
  const pathname = usePathname() ?? '/';
  const route = routeKey(pathname);
  const cleanPath = pathname.replace(/^\/en(?=\/|$)/, '') || '/';
  const { theme, toggle: toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [accountPath, setAccountPath] = useState('/login');
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close menus on navigation
    setMobileOpen(false);
    setOpenMenu(null);
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      setLoggedIn(Boolean(raw));
      if (raw) {
        const parsed = JSON.parse(raw) as { email?: string };
        setUserEmail(parsed.email || null);
      } else {
        setUserEmail(null);
      }
      // Staff land on /admin, donors on /account — never the wrong area.
      setAccountPath(
        raw
          ? dashboardPathForStoredRole(localStorage.getItem(ROLE_STORAGE_KEY))
          : '/login',
      );
    } catch {
      setLoggedIn(false);
      setUserEmail(null);
      setAccountPath('/login');
    }
  }, [pathname]);

  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node))
        setOpenMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [openMenu]);

  const langHref =
    locale === 'bn' ? `/en${cleanPath === '/' ? '' : cleanPath}` : cleanPath;

  const mobileAll: Array<[string, string, { bn: string; en: string }]> = [
    ...MOBILE_ALL,
    [
      loggedIn ? 'account' : 'login',
      accountPath,
      loggedIn
        ? accountPath === '/admin'
          ? { bn: 'ড্যাশবোর্ড', en: 'Dashboard' }
          : { bn: 'আমার দান', en: 'My Donations' }
        : { bn: 'লগইন', en: 'Sign In' },
    ],
  ];

  const isChildActive = (path: string) =>
    cleanPath === path || cleanPath.startsWith(`${path}/`);

  return (
    <header id="site-header" className="fixed inset-x-0 top-0 z-50 print:hidden">
      <div
        className={`glass-soft border-b transition-shadow duration-300 ${
          scrolled ? 'shadow-[0_8px_32px_rgba(0,0,0,0.32)]' : ''
        }`}
        style={{
          borderColor: scrolled
            ? 'rgba(212, 175, 55, 0.34)'
            : 'var(--glass-border)',
        }}
      >
        <div className="mx-auto flex h-[68px] max-w-7xl items-center gap-2 px-3 sm:px-6">
          <Link
            href={withLocale(locale, '/')}
            className="group mr-1 flex flex-none items-center gap-2.5"
            aria-label="home"
          >
            <span
              className="flex h-10 w-10 flex-none items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-[1.04]"
              style={{
                background:
                  'linear-gradient(135deg,var(--emerald-deep),var(--secondary))',
                border: '1px solid var(--accent-gold)',
                boxShadow: 'inset 0 1px 0 rgba(243,217,139,0.28), 0 4px 14px rgba(0,0,0,0.22)',
                color: 'var(--accent-champagne)',
              }}
            >
              <TplIcon name="star" size={21} />
            </span>
            <span className="hidden text-left leading-tight sm:block">
              <span
                className={`block text-[14px] font-bold tracking-tight ${locale === 'bn' ? 'font-bnD' : ''}`}
              >
                {loc(
                  { bn: 'ফান্দাউক দরবার শরীফ', en: 'Fandauk Darbar' },
                  locale,
                )}
              </span>
              <span className="muted block text-[10px] tracking-wide">
                {loc(
                  {
                    bn: 'নাসিরনগর, ব্রাহ্মণবাড়িয়া',
                    en: 'Nasirnagar, Brahmanbaria',
                  },
                  locale,
                )}
              </span>
            </span>
          </Link>

          <nav
            ref={navRef}
            className="hidden flex-1 items-center justify-center gap-1 xl:flex"
            aria-label="primary"
          >
            {NAV.map((item) => {
              const active = item.matches.includes(route);
              if (!item.children) {
                return (
                  <Link
                    key={item.key}
                    href={withLocale(locale, item.path)}
                    className={`nav-pill${active ? ' on' : ''}`}
                    aria-current={active ? 'page' : undefined}
                  >
                    {loc(item.label, locale)}
                  </Link>
                );
              }
              const open = openMenu === item.key;
              return (
                <div
                  key={item.key}
                  className="relative"
                  onMouseEnter={() => setOpenMenu(item.key)}
                  onMouseLeave={() => setOpenMenu(null)}
                >
                  <button
                    className={`nav-pill inline-flex items-center gap-1${active || open ? ' on' : ''}`}
                    onClick={() => setOpenMenu(open ? null : item.key)}
                    aria-expanded={open}
                    aria-haspopup="true"
                    aria-current={active ? 'page' : undefined}
                  >
                    {loc(item.label, locale)}
                    <span
                      className="inline-flex transition-transform duration-200"
                      style={{
                        transform: open ? 'rotate(180deg)' : 'none',
                      }}
                    >
                      <TplIcon name="chevD" size={12} />
                    </span>
                  </button>
                  <div
                    className={`absolute top-full z-50 pt-2 transition-all duration-200 ${
                      item.align === 'right' ? 'right-0' : 'left-0'
                    } ${
                      open
                        ? 'visible translate-y-0 opacity-100'
                        : 'pointer-events-none invisible translate-y-1 opacity-0'
                    }`}
                  >
                    <div className="glass w-60 rounded-2xl p-2 shadow-2xl">
                      {item.children.map((child) => (
                        <Link
                          key={child.key}
                          href={withLocale(locale, child.path)}
                          className={`tool-tab${isChildActive(child.path) ? ' on' : ''}`}
                          onClick={() => setOpenMenu(null)}
                        >
                          {loc(child.label, locale)}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            <Link
              href={withLocale(locale, '/search')}
              className="icon-btn"
              aria-label={loc({ bn: 'খুঁজুন', en: 'Search' }, locale)}
              title={loc({ bn: 'খুঁজুন', en: 'Search' }, locale)}
            >
              <TplIcon name="search" size={17} />
            </Link>
            <Link
              href={withLocale(locale, '/donate')}
              className="btn-gold hidden !px-4 !py-2 !text-[12.5px] md:inline-flex"
            >
              <TplIcon name="heart" size={14} />{' '}
              {loc({ bn: 'দান', en: 'Donate' }, locale)}
            </Link>
            <Link
              href={langHref}
              className="icon-btn"
              aria-label="language"
            >
              <span className="text-[11px] font-extrabold">
                {locale === 'bn' ? 'EN' : 'বাং'}
              </span>
            </Link>
            <button
              className="icon-btn"
              onClick={toggleTheme}
              aria-label="theme"
            >
              <TplIcon
                name={theme === 'dark' ? 'sun' : 'moon'}
                size={17}
              />
            </button>
            <Link
              href={withLocale(locale, accountPath)}
              className="icon-btn relative"
              aria-label={
                loggedIn
                  ? userEmail || 'account'
                  : loc({ bn: 'লগইন', en: 'Sign In' }, locale)
              }
              title={
                loggedIn
                  ? userEmail || undefined
                  : loc({ bn: 'লগইন', en: 'Sign In' }, locale)
              }
            >
              <TplIcon name="user" size={17} />
              {loggedIn ? (
                <span
                  className="absolute right-0.5 top-0.5 h-2.5 w-2.5 rounded-full border-2"
                  style={{
                    background: 'var(--ok)',
                    borderColor: 'var(--primary)',
                  }}
                />
              ) : null}
            </Link>
            <button
              className="icon-btn xl:hidden"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="menu"
              aria-expanded={mobileOpen}
            >
              <TplIcon name={mobileOpen ? 'x' : 'menu'} size={18} />
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <div
            className="max-h-[72vh] overflow-y-auto border-t px-4 py-4 xl:hidden"
            style={{ borderColor: 'var(--glass-border)' }}
          >
            <div className="grid grid-cols-2 gap-1.5">
              {mobileAll.map(([key, path, label]) => (
                <Link
                  key={key}
                  href={withLocale(locale, path)}
                  className={`tool-tab${route === key || cleanPath === path ? ' on' : ''}`}
                  onClick={() => setMobileOpen(false)}
                >
                  {loc(label, locale)}
                </Link>
              ))}
            </div>
            <div
              className="mt-3 flex gap-2 pt-3"
              style={{ borderTop: '1px solid var(--glass-border)' }}
            >
              <Link
                href={langHref}
                className="btn-soft flex-1 !py-2 text-[12px]"
              >
                <TplIcon name="globe" size={14} />{' '}
                {locale === 'bn' ? 'English' : 'বাংলা'}
              </Link>
              <button
                className="btn-soft flex-1 !py-2 text-[12px]"
                onClick={toggleTheme}
              >
                <TplIcon
                  name={theme === 'dark' ? 'sun' : 'moon'}
                  size={14}
                />{' '}
                {theme === 'dark'
                  ? loc({ bn: 'আলো', en: 'Light' }, locale)
                  : loc({ bn: 'রাত', en: 'Dark' }, locale)}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
}
