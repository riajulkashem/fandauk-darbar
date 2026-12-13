'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale } from 'next-intl';
import { cn } from '@/lib/utils';

/**
 * বাংলা | EN toggle for the current path.
 * bn is unprefixed and en is /en-prefixed (localePrefix: 'as-needed'),
 * so switching only adds/removes that prefix.
 */
export function LanguageSwitch({ className }: { className?: string }) {
  const locale = useLocale();
  const pathname = usePathname() ?? '/';

  const enPath =
    pathname === '/en' || pathname.startsWith('/en/')
      ? pathname
      : pathname === '/'
        ? '/en'
        : `/en${pathname}`;
  const bnPath =
    pathname === '/en'
      ? '/'
      : pathname.startsWith('/en/')
        ? pathname.slice(3)
        : pathname;

  const itemClasses = (active: boolean) =>
    cn(
      'inline-flex min-h-11 items-center px-2 text-sm font-semibold',
      active ? 'text-primary' : 'text-text/50 hover:text-primary',
    );

  return (
    <div className={cn('flex items-center', className)} aria-label="Language">
      <Link
        href={bnPath}
        hrefLang="bn"
        aria-current={locale === 'bn' ? 'true' : undefined}
        className={itemClasses(locale === 'bn')}
      >
        বাংলা
      </Link>
      <span aria-hidden="true" className="text-sand">
        |
      </span>
      <Link
        href={enPath}
        hrefLang="en"
        aria-current={locale === 'en' ? 'true' : undefined}
        className={itemClasses(locale === 'en')}
      >
        EN
      </Link>
    </div>
  );
}
