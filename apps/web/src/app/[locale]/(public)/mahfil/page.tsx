import { MahfilSection } from '@/components/template/sections/mahfil';
import { API_ENABLED } from '@/lib/api';
import { mahfilsToEvents } from '@/lib/template-adapters';
import { mahfilRepository } from '@/features/mahfil/repository';
import type { Locale } from '@/i18n/routing';

export default async function MahfilPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const events = API_ENABLED
    ? mahfilsToEvents(await mahfilRepository.list())
    : undefined;
  return <MahfilSection locale={locale} standalone events={events} />;
}
