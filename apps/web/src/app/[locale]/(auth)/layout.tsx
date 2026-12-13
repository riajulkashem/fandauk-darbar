import { SiteShell } from '@/components/layout/site-shell';
import type { Locale } from '@/i18n/routing';

export default async function AuthLayout({
  children,
  params,
}: LayoutProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  return <SiteShell locale={locale}>{children}</SiteShell>;
}
