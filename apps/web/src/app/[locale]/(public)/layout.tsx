import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

export default async function PublicLayout({
  children,
}: LayoutProps<'/[locale]'>) {
  const t = await getTranslations('site');
  const nav = await getTranslations('nav');

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-emerald-950/10 px-4 py-3 sm:px-8">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
          <Link href="/" className="text-lg font-semibold">
            {t('name')}
          </Link>
          <nav aria-label="Primary" className="flex gap-4 text-sm">
            <Link href="/">{nav('home')}</Link>
            <span aria-hidden="true">·</span>
            <Link href="/">{nav('donate')}</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">
        {children}
      </main>
      <footer className="border-t border-emerald-950/10 px-4 py-4 text-sm sm:px-8">
        <div className="mx-auto w-full max-w-6xl">{t('name')}</div>
      </footer>
    </div>
  );
}
