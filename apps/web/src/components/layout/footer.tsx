import Image from 'next/image';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';
import { VerifyTag } from '../ui/verify-tag';

const EXPLORE_PATHS = [
  { key: 'about', path: '/about' },
  { key: 'mahfil', path: '/mahfil' },
  { key: 'institutions', path: '/institutions' },
  { key: 'membership', path: '/membership' },
  { key: 'gallery', path: '/gallery' },
  { key: 'notices', path: '/notices' },
  { key: 'contact', path: '/contact' },
] as const;

const TOOL_PATHS = [
  { key: 'prayerTimes', path: '/tools/prayer-times' },
  { key: 'hijri', path: '/tools/hijri' },
  { key: 'qibla', path: '/tools/qibla' },
  { key: 'zakat', path: '/tools/zakat' },
  { key: 'tasbih', path: '/tools/tasbih' },
  { key: 'duas', path: '/tools/duas' },
] as const;

export async function Footer({ locale }: { locale: Locale }) {
  const site = await getTranslations({ locale, namespace: 'site' });
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const tools = await getTranslations({ locale, namespace: 'tools' });
  const footer = await getTranslations({ locale, namespace: 'footer' });
  const common = await getTranslations({ locale, namespace: 'common' });

  return (
    <footer className="bg-night text-bg print:hidden">
      <div className="shell grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Image
            src="/logo.png"
            alt={site('name')}
            width={1024}
            height={678}
            className="w-60 max-w-full"
          />
          <p className="mt-2 text-bg/70">{site('tagline')}</p>
          <p className="mt-4 text-sm text-bg/50">{footer('privacyNote')}</p>
        </div>

        <nav aria-label={footer('exploreTitle')}>
          <h2 className="font-semibold">{footer('exploreTitle')}</h2>
          <ul className="mt-3 space-y-2">
            {EXPLORE_PATHS.map(({ key, path }) => (
              <li key={key}>
                <Link
                  href={withLocale(locale, path)}
                  className="inline-flex min-h-11 items-center text-bg/80 hover:text-bg"
                >
                  {nav(key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label={footer('toolsTitle')}>
          <h2 className="font-semibold">{footer('toolsTitle')}</h2>
          <ul className="mt-3 space-y-2">
            {TOOL_PATHS.map(({ key, path }) => (
              <li key={key}>
                <Link
                  href={withLocale(locale, path)}
                  className="inline-flex min-h-11 items-center text-bg/80 hover:text-bg"
                >
                  {tools(key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="font-semibold">{footer('contactTitle')}</h2>
          <address className="mt-3 space-y-2 not-italic text-bg/80">
            <p>{footer('address')}</p>
            <p>
              {footer('phone')}
              <VerifyTag locale={locale} />
            </p>
          </address>
          <p className="mt-6 font-semibold text-bg">{footer('socialTitle')}</p>
          <ul className="mt-2 space-y-1 text-bg/80">
            <li>
              Facebook
              <VerifyTag locale={locale} />
            </li>
            <li>
              YouTube
              <VerifyTag locale={locale} />
            </li>
          </ul>
          <p className="mt-4 text-sm text-bg/50">{footer('prayerNote')}</p>
          <p className="mt-2 text-sm text-bg/40">{common('sampleNote')}</p>
        </div>
      </div>
    </footer>
  );
}
