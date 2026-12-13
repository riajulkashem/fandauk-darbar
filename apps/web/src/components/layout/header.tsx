import Image from 'next/image';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';
import { Button } from '../ui/button';
import { LanguageSwitch } from './language-switch';
import { MobileNav, type NavLinkItem } from './mobile-nav';

/** Primary nav — locked list in final plan §3 (max 6 header items). */
const NAV_PATHS = [
  { key: 'about', path: '/about' },
  { key: 'mahfil', path: '/mahfil' },
  { key: 'activities', path: '/activities' },
  { key: 'gallery', path: '/gallery' },
  { key: 'islamicTools', path: '/tools' },
] as const;

export async function Header({ locale }: { locale: Locale }) {
  const site = await getTranslations({ locale, namespace: 'site' });
  const nav = await getTranslations({ locale, namespace: 'nav' });

  const links: NavLinkItem[] = NAV_PATHS.map(({ key, path }) => ({
    label: nav(key),
    href: withLocale(locale, path),
  }));

  return (
    <header className="sticky top-0 z-40 border-b border-sand bg-bg/95 backdrop-blur print:hidden">
      <div className="shell relative flex min-h-16 items-center justify-between gap-3">
        <Link
          href={withLocale(locale, '/')}
          className="flex items-center gap-2.5"
        >
          <Image
            src="/logo-mark.png"
            alt=""
            width={512}
            height={215}
            className="h-8 w-auto sm:h-10"
            priority
          />
          <span className="whitespace-nowrap font-display text-base font-bold text-primary sm:text-xl">
            {site('name')}
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-6 sm:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-base text-text/80 hover:text-primary"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-3">
          <LanguageSwitch className="hidden sm:flex" />
          <span className="hidden sm:inline-flex">
            <Button
              href={withLocale(locale, '/donate')}
              variant="accent"
              size="sm"
            >
              {nav('donate')}
            </Button>
          </span>
          <MobileNav links={links} />
        </div>
      </div>
    </header>
  );
}
