import { ContactSection } from '@/components/template/sections/contact';
import type { Locale } from '@/i18n/routing';

export default async function ContactPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  return <ContactSection locale={locale} standalone />;
}
