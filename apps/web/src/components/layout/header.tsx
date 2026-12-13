import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';
import { Button } from '../ui/button';
import { LanguageSwitch } from './language-switch';
import { MobileNav, type NavLinkItem } from './mobile-nav';

/** Primary nav (max 5 items + donate + login — website-plan §4). */
const NAV_PATHS = [
  { key: 'about', path: '/about' },
  { key: 'mahfil', path: '/mahfil' },
  { key: 'institutions', path: '/institutions' },
  { key: 'gallery', path: '/gallery' },
  { key: 'contact', path: '/contact' },
] as const;

export async function Header({ locale }: { locale: Locale }) {
  const site = await getTranslations({ locale, namespace: 'site' });
  const nav = await getTranslations({ locale, namespace: 'nav' });

  const links: NavLinkItem[] = NAV_PATHS.map(({ key, path }) => ({
    label: nav(key),
    href: withLocale(locale, path),
  }));

  return (
    <header className="sticky top-0 z-40 border-b border-sand bg-paper/95 backdrop-blur">
      <div className="shell relative flex min-h-16 items-center justify-between gap-3">
        <Link
          href={withLocale(locale, '/')}
          className="font-display text-lg font-bold text-forest sm:text-xl"
        >
          {site('name')}
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-6 sm:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-base text-ink/80 hover:text-forest"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-3">
          <Link
            href={withLocale(locale, '/login')}
            className="hidden min-h-11 items-center px-2 text-sm text-ink/70 hover:text-forest md:inline-flex"
          >
            {nav('donorLogin')}
          </Link>
          <LanguageSwitch className="hidden sm:flex" />
          <Button
            href={withLocale(locale, '/donate')}
            variant="brass"
            size="sm"
            className="hidden sm:inline-flex"
          >
            {nav('donate')}
          </Button>
          <MobileNav links={links} />
        </div>
      </div>
    </header>
  );
}
