import type { Metadata } from 'next';
import { Amiri, Hind_Siliguri, Noto_Serif_Bengali } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { MotionProvider } from '@/components/motion/motion-provider';
import '../globals.css';

/*
 * Fonts (docs/website-plan.md §1): Hind Siliguri = body/UI (Bangla-first),
 * Noto Serif Bengali = display headings, Amiri = Arabic (Quran/duas only).
 * Self-hosted by next/font with display: swap; mapped to Tailwind tokens
 * in globals.css. Only used weights/subsets are downloaded.
 */
const bodyFont = Hind_Siliguri({
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600'],
  variable: '--font-body',
  display: 'swap',
});

const displayFont = Noto_Serif_Bengali({
  subsets: ['bengali', 'latin'],
  weight: ['600', '700'],
  variable: '--font-serif-bn',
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
      images: ['/opengraph-image'],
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
      className={`${bodyFont.variable} ${displayFont.variable} ${arabicFont.variable}`}
    >
      <body className="bg-bg font-sans text-text antialiased">
        <MotionProvider>
          <NextIntlClientProvider locale={locale} messages={messages}>
            {children}
          </NextIntlClientProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
