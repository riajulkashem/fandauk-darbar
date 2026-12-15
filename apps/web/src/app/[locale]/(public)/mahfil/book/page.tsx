import { BookingView } from '@/features/mahfil/components/booking-view';
import { API_ENABLED } from '@/lib/api';
import { mahfilsToEvents } from '@/lib/template-adapters';
import { mahfilRepository } from '@/features/mahfil/repository';
import type { Locale } from '@/i18n/routing';

/** Booking request (template bookingView); ?event=e2 or legacy ?slot=. */
export default async function MahfilBookPage({
  params,
  searchParams,
}: PageProps<'/[locale]/mahfil/book'>) {
  const locale = (await params).locale as Locale;
  const { event, slot } = await searchParams;
  let initialEventId: string | undefined;
  if (typeof event === 'string') initialEventId = event;
  else if (typeof slot === 'string') {
    initialEventId = slot.includes('annual')
      ? 'e1'
      : slot.includes('monthly')
        ? 'e2'
        : 'e1';
  }
  const events = API_ENABLED
    ? mahfilsToEvents(await mahfilRepository.list())
    : undefined;
  return (
    <BookingView locale={locale} initialEventId={initialEventId} events={events} />
  );
}
