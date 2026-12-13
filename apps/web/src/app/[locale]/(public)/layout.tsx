import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';

export default async function PublicLayout({
  children,
  params,
}: LayoutProps<'/[locale]'>) {
  // Root [locale] layout already 404s unsupported locales.
  const locale = (await params).locale as Locale;
  const common = await getTranslations({ locale, namespace: 'common' });

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-forest focus:px-4 focus:py-2 focus:text-white"
      >
        {common('skipToContent')}
      </a>
      <Header locale={locale} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer locale={locale} />
    </div>
  );
}
