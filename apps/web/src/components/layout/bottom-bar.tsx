'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { CalendarDays, Clock, HeartHandshake, Home, Menu } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LanguageSwitch } from './language-switch';
import type { NavLinkItem } from './mobile-nav';

interface BottomBarProps {
  /** Primary items (home, mahfil, donate, prayer) — already locale-prefixed. */
  items: NavLinkItem[];
  donateHref: string;
  /** Full menu list for the expandable panel (includes login). */
  menuLinks: NavLinkItem[];
}

/**
 * Phone bottom bar (final plan §3): হোম · মাহফিল · দান · নামাজ · মেনু.
 * Client component because the menu panel toggles. Rendered only on
 * mobile (sm:hidden); the public layout adds bottom padding to match.
 */
export function BottomBar({ items, donateHref, menuLinks }: BottomBarProps) {
  const [open, setOpen] = useState(false);
  const common = useTranslations('common');

  return (
    <div className="sm:hidden print:hidden">
      {open ? (
        <div className="fixed inset-x-0 bottom-16 z-40 border-t border-sand bg-bg shadow-lg">
          <nav aria-label="Primary" className="shell py-4">
            <ul className="flex flex-col">
              {menuLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="flex min-h-11 items-center border-b border-sand/60 text-base text-text last:border-b-0"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <LanguageSwitch className="mt-3" />
          </nav>
        </div>
      ) : null}

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-sand bg-bg/97 pb-[env(safe-area-inset-bottom)] backdrop-blur"
      >
        <ul className="grid grid-cols-5">
          {items.map((item, index) => {
            const isDonate = item.href === donateHref;
            const Icon = [Home, CalendarDays, HeartHandshake, Clock][index];
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    'flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[13px] font-medium',
                    isDonate ? 'text-accent-ink' : 'text-text/80',
                  )}
                >
                  {Icon ? <Icon aria-hidden="true" className="h-5 w-5" /> : null}
                  {item.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
              className="flex min-h-14 w-full flex-col items-center justify-center gap-0.5 px-1 text-[13px] font-medium text-text/80"
            >
              <Menu aria-hidden="true" className="h-5 w-5" />
              {common('menu')}
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
