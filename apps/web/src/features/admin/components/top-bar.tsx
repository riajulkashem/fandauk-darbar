'use client';

/**
 * Why client: current-page title/breadcrumb from pathname, module search
 * navigation, mobile drawer toggle and language switch for the current
 * path — all traditional topbar behaviours.
 */
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Bell, ChevronRight, Menu, Search, X } from 'lucide-react';
import { AdminNav, type AdminNavGroup, type AdminNavItem } from './admin-nav';
import { DemoLogoutButton, RoleSwitcher } from './role-switcher';
import type { AdminRole } from '../types';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';

function stripLocale(p: string): string {
  return p === '/en' || p.startsWith('/en/') ? p.slice(3) || '/' : p;
}

export function TopBar({
  locale,
  role,
  groups,
  items,
  meName,
  meInitials,
  roleLabel,
  pendingCount,
  bellHref,
  siteName,
}: {
  locale: Locale;
  role: AdminRole;
  groups: AdminNavGroup[];
  items: AdminNavItem[];
  meName: string;
  meInitials: string;
  roleLabel: string;
  pendingCount: number;
  bellHref: string;
  siteName: string;
}) {
  const t = useTranslations('admin');
  const pathname = usePathname() ?? '';
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [noHit, setNoHit] = useState(false);

  const current = stripLocale(pathname);
  const activeItem =
    items.find((i) => i.module === 'dashboard' && current === '/admin') ??
    items.find((i) => current.startsWith(i.href.replace(/^\/en/, '')) && i.module !== 'dashboard');
  const otherLocale: Locale = locale === 'bn' ? 'en' : 'bn';

  function onSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) return;
    const hit =
      items.find((i) => i.label.toLowerCase() === q) ??
      items.find((i) => i.label.toLowerCase().includes(q));
    if (hit) {
      setNoHit(false);
      router.push(hit.href);
    } else {
      setNoHit(true);
    }
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--adm-line)] bg-white">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
          <button
            type="button"
            className="icon-btn lg:hidden"
            aria-label={t('nav.dashboard')}
            onClick={() => setOpen(true)}
          >
            <Menu size={18} />
          </button>

          {/* Breadcrumb */}
          <div className="hidden min-w-0 items-center gap-1.5 text-[13px] sm:flex">
            <Link href={withLocale(locale, '/admin')} style={{ color: 'var(--adm-mute)' }} className="hover:underline">
              {t('title')}
            </Link>
            <ChevronRight size={14} style={{ color: 'var(--adm-mute)' }} />
            <span className="truncate font-semibold">{activeItem?.label ?? t('nav.dashboard')}</span>
          </div>
          <span className="truncate text-[15px] font-bold sm:hidden">
            {activeItem?.label ?? t('nav.dashboard')}
          </span>

          {/* Global module search */}
          <form onSubmit={onSearch} className="relative ml-auto hidden w-56 md:block xl:w-72">
            <Search
              size={16}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
              style={{ color: 'var(--adm-mute)' }}
            />
            <input
              className="inp !bg-[#f3f6f4] !pl-9"
              placeholder={t('globalSearch')}
              aria-label={t('globalSearch')}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setNoHit(false);
              }}
              list="admin-module-search"
            />
            {noHit ? (
              <span className="absolute top-full left-0 mt-1 text-[11px] font-semibold whitespace-nowrap text-red-600">
                {t('searchNoResults')}
              </span>
            ) : null}
            <datalist id="admin-module-search">
              {items.map((i) => (
                <option key={i.module} value={i.label} />
              ))}
            </datalist>
          </form>

          <div className="ml-auto flex items-center gap-2 md:ml-0">
            <RoleSwitcher current={role} />

            <Link
              href={bellHref}
              className="icon-btn relative"
              aria-label={t('notifications')}
              title={t('notifications')}
            >
              <Bell size={17} />
              {pendingCount > 0 ? (
                <span className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#c0392b] px-1 text-[10px] font-bold text-white">
                  {pendingCount}
                </span>
              ) : null}
            </Link>

            <Link
              href={withLocale(otherLocale, current)}
              className="btn-soft !px-3 !py-2 !text-[12px] font-bold"
            >
              {otherLocale === 'en' ? 'EN' : 'বাংলা'}
            </Link>

            <div className="ml-1 hidden items-center gap-2.5 xl:flex">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--adm-emerald)] text-[12px] font-bold text-white">
                {meInitials}
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block max-w-36 truncate text-[13px] font-semibold">{meName}</span>
                <span className="block text-[11px]" style={{ color: 'var(--adm-mute)' }}>
                  {roleLabel}
                </span>
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="close"
            className="absolute inset-0 bg-black/50"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-[var(--adm-sidebar)]">
            <div className="flex flex-none items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <p className="text-[11px] font-bold text-[#d4af37]">
                  {siteName}
                </p>
                <p className="mt-0.5 text-base font-bold text-white">{t('title')}</p>
              </div>
              <button
                type="button"
                className="grid h-9 w-9 place-items-center rounded-lg border border-white/20 text-white"
                aria-label="close"
                onClick={() => setOpen(false)}
              >
                <X size={17} />
              </button>
            </div>
            <div className="adm-scroll min-h-0 flex-1 overflow-y-auto px-3 py-4" onClick={() => setOpen(false)}>
              <AdminNav groups={groups} orientation="vertical" />
            </div>
            <div className="flex flex-none items-center gap-3 border-t border-white/10 p-4">
              <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-[#d4af37] text-[12px] font-bold text-[#1a1208]">
                {meInitials}
              </span>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-[13px] font-semibold text-white">{meName}</p>
                <p className="truncate text-[11px] text-white/55">{roleLabel}</p>
              </div>
              <DemoLogoutButton label={t('logoutDemo')} />
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
