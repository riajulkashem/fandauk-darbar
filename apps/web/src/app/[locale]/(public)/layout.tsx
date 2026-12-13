import type { Locale } from '@/i18n/routing';
import { SiteShell } from '@/components/layout/site-shell';

export default async function PublicLayout({
  children,
  params,
}: LayoutProps<'/[locale]'>) {
  // Root [locale] layout already 404s unsupported locales.
  const locale = (await params).locale as Locale;
  return <SiteShell locale={locale}>{children}</SiteShell>;
}
