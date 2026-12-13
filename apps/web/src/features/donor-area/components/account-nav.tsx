'use client';

/**
 * Why client: active-link styling from pathname + logout clearing the
 * mock session. Hidden in print so receipts print cleanly.
 */
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { cn, withLocale } from '@/lib/utils';
import { SESSION_COOKIE, SESSION_KEY } from '../session';

export function AccountNav() {
  const t = useTranslations('donorPage');
  const locale = useLocale() as 'bn' | 'en';
  const pathname = usePathname() ?? '';
  const router = useRouter();

  const stripLocale = (p: string) =>
    p === '/en' || p.startsWith('/en/') ? p.slice(3) || '/' : p;
  const current = stripLocale(pathname);

  const links = [
    { label: t('dashboard'), href: withLocale(locale, '/account'), path: '/account' },
    { label: t('donationsTitle'), href: withLocale(locale, '/account/donations'), path: '/account/donations' },
  ];

  function logout() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // storage unavailable — navigation still proceeds
    }
    document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0`;
    router.push(withLocale(locale, '/login'));
  }

  return (
    <div className="border-b border-sand bg-surface/70 print:hidden">
      <div className="shell flex items-center justify-between gap-3">
        <nav aria-label={t('dashboard')} className="flex gap-1">
          {links.map((link) => {
            const active =
              link.path === '/account'
                ? current === '/account'
                : current.startsWith(link.path);
            return (
              <Link
                key={link.path}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-12 items-center border-b-2 px-3 font-medium',
                  active
                    ? 'border-accent text-primary'
                    : 'border-transparent text-text/65 hover:text-primary',
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={logout}
          className="inline-flex min-h-12 items-center px-3 font-medium text-danger hover:underline"
        >
          {t('logout')}
        </button>
      </div>
    </div>
  );
}
