import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { BottomBar } from '@/components/layout/bottom-bar';
import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';
import type { NavLinkItem } from '@/components/layout/mobile-nav';
import { withLocale } from '@/lib/utils';

export default async function PublicLayout({
  children,
  params,
}: LayoutProps<'/[locale]'>) {
  // Root [locale] layout already 404s unsupported locales.
  const locale = (await params).locale as Locale;
  const common = await getTranslations({ locale, namespace: 'common' });
  const nav = await getTranslations({ locale, namespace: 'nav' });

  const bottomItems: NavLinkItem[] = [
    { label: nav('home'), href: withLocale(locale, '/') },
    { label: nav('mahfil'), href: withLocale(locale, '/mahfil') },
    { label: nav('donate'), href: withLocale(locale, '/donate') },
    { label: nav('prayer'), href: withLocale(locale, '/tools/prayer-times') },
  ];

  const menuLinks: NavLinkItem[] = [
    { label: nav('about'), href: withLocale(locale, '/about') },
    { label: nav('mahfil'), href: withLocale(locale, '/mahfil') },
    { label: nav('activities'), href: withLocale(locale, '/activities') },
    { label: nav('institutions'), href: withLocale(locale, '/institutions') },
    { label: nav('gallery'), href: withLocale(locale, '/gallery') },
    { label: nav('notices'), href: withLocale(locale, '/notices') },
    { label: nav('membership'), href: withLocale(locale, '/membership') },
    { label: nav('contact'), href: withLocale(locale, '/contact') },
    { label: nav('islamicTools'), href: withLocale(locale, '/tools') },
    { label: nav('donorLogin'), href: withLocale(locale, '/login') },
  ];

  return (
    <div className="flex min-h-screen flex-col pb-16 sm:pb-0">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-white"
      >
        {common('skipToContent')}
      </a>
      <Header locale={locale} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer locale={locale} />
      <BottomBar
        items={bottomItems}
        donateHref={withLocale(locale, '/donate')}
        menuLinks={menuLinks}
      />
    </div>
  );
}
