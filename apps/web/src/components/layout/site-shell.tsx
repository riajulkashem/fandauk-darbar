import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { Player } from '../template/player';
import { ToastRoot } from '../template/primitives';
import { Footer } from './footer';
import { Header } from './header';
import { contentRepository } from '@/features/content/repository';

/**
 * Shared public shell — template chrome (fixed glass header, footer,
 * bottom zikr player, toasts). Used by the (public) and (account)
 * groups and the (auth) login page, like the template's global chrome.
 */
export async function SiteShell({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  const common = await getTranslations({ locale, namespace: 'common' });
  const [contact, galleryMedia] = await Promise.all([
    contentRepository.contact(),
    contentRepository.galleryMedia(),
  ]);

  return (
    <div className="content-layer flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[80] focus:not-sr-only btn-gold"
      >
        {common('skipToContent')}
      </a>
      <Header locale={locale} />
      <main id="main-content" className="flex-1 pt-16">
        {children}
      </main>
      <Footer locale={locale} contact={contact} />
      <Player locale={locale} tracks={galleryMedia.tracks} />
      <ToastRoot />
    </div>
  );
}
