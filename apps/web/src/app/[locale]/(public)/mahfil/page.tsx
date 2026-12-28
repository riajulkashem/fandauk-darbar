import { MahfilSection } from '@/components/template/sections/mahfil';
import { API_ENABLED } from '@/lib/api';
import { mahfilsToEvents } from '@/lib/template-adapters';
import { contentRepository } from '@/features/content/repository';
import { mahfilRepository } from '@/features/mahfil/repository';
import type { Locale } from '@/i18n/routing';

export default async function MahfilPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const [section, events] = await Promise.all([
    contentRepository.mahfilSection(),
    API_ENABLED
      ? mahfilRepository.list().then(mahfilsToEvents)
      : Promise.resolve(undefined),
  ]);
  return <MahfilSection locale={locale} standalone section={section} events={events} />;
}
