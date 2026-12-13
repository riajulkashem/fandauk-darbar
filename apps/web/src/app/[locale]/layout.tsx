import type { Metadata } from 'next';
import Script from 'next/script';
import {
  Amiri,
  Cinzel_Decorative,
  Cormorant_Garamond,
  Hind_Siliguri,
  Plus_Jakarta_Sans,
  Tiro_Bangla,
} from 'next/font/google';
import { WebglBg } from '@/components/template/webgl-bg';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import '../globals.css';

/*
 * Fonts — template type system (docs/design/reference-template.html):
 * BN body Hind Siliguri, BN display Tiro Bangla (.font-bnD), EN body
 * Plus Jakarta Sans, EN display Cinzel Decorative (.font-enD), Amiri =
 * Arabic (Quran/duas only). Self-hosted by next/font with display: swap;
 * mapped to Tailwind tokens in globals.css, where [lang="en"] remaps
 * --font-body/--font-serif-bn to the English faces. Only used
 * weights/subsets are downloaded.
 */
const bodyFont = Hind_Siliguri({
  subsets: ['bengali', 'latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
});

const displayFont = Tiro_Bangla({
  subsets: ['bengali', 'latin'],
  weight: ['400'],
  style: ['normal', 'italic'],
  variable: '--font-serif-bn',
  display: 'swap',
});

const enBodyFont = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

const enDisplayFont = Cinzel_Decorative({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-cinzel',
  display: 'swap',
});

const serifEnFont = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});

const arabicFont = Amiri({
  subsets: ['arabic'],
  weight: ['400', '700'],
  variable: '--font-amiri',
  display: 'swap',
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LayoutProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'site' });

  const description = t('tagline');
  return {
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
    ),
    title: t('name'),
    description,
    openGraph: {
      title: t('name'),
      description,
      type: 'website',
      siteName: t('name'),
      locale: locale === 'bn' ? 'bn_BD' : 'en_US',
      alternateLocale: [locale === 'bn' ? 'en_US' : 'bn_BD'],
      images: ['/og.png'],
    },
    twitter: {
      card: 'summary_large_image',
      title: t('name'),
      description,
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<'/[locale]'>) {
  const { locale } = await params;

  if (!(routing.locales as readonly string[]).includes(locale)) {
    notFound();
  }

  const messages = await getMessages();

  return (
    <html
      lang={locale}
      data-theme="dark"
      suppressHydrationWarning
      className={`${bodyFont.variable} ${displayFont.variable} ${enBodyFont.variable} ${enDisplayFont.variable} ${serifEnFont.variable} ${arabicFont.variable}`}
    >
      <body className="antialiased">
        {/* Template boot (fds-theme from localStorage, before paint). */}
        <Script id="fds-boot" strategy="beforeInteractive">
          {`(function(){try{var t=localStorage.getItem('fds-theme')||'dark';document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`}
        </Script>
        {/* Template ambience (reference-template.html #aurora/#grain/#webgl-bg). */}
        <div id="aurora" aria-hidden="true">
          <div className="a1" />
          <div className="a2" />
          <div className="a3" />
        </div>
        <WebglBg />
        <div id="grain" aria-hidden="true" />
        <NextIntlClientProvider locale={locale} messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
