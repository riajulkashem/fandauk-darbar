import { ContactSection } from '@/components/template/sections/contact';
import { contentRepository } from '@/features/content/repository';
import type { Locale } from '@/i18n/routing';

export default async function ContactPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const [contact, section] = await Promise.all([
    contentRepository.contact(),
    contentRepository.contactSection(),
  ]);
  return (
    <ContactSection locale={locale} standalone contact={contact} section={section} />
  );
}
