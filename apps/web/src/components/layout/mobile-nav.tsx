'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { LanguageSwitch } from './language-switch';

export interface NavLinkItem {
  label: string;
  href: string;
}

/**
 * Mobile menu: simple toggle panel (no nested submenus — YAGNI).
 * Labels/hrefs are prepared by the server Header; chrome strings come
 * from messages via useTranslations.
 */
export function MobileNav({ links }: { links: NavLinkItem[] }) {
  const [open, setOpen] = useState(false);
  const t = useTranslations('common');

  return (
    <div className="sm:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-nav-panel"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-medium text-primary hover:bg-primary/5"
      >
        {open ? (
          <X aria-hidden="true" className="h-5 w-5" />
        ) : (
          <Menu aria-hidden="true" className="h-5 w-5" />
        )}
        {t('menu')}
      </button>

      <div
        id="mobile-nav-panel"
        hidden={!open}
        className={cn(
          'absolute inset-x-0 top-full border-b border-sand bg-bg shadow-lg',
        )}
      >
        <nav aria-label="Primary" className="shell py-4">
          <ul className="flex flex-col">
            {links.map((link) => (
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
    </div>
  );
}
