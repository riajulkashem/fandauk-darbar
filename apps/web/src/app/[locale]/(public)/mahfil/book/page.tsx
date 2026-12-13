import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { BookingForm } from '@/features/mahfil/components/booking-form';
import { mahfilRepository } from '@/features/mahfil/repository';
import type { Locale } from '@/i18n/routing';
import { formatDate } from '@/lib/format';
import { pickLocalized, withLocale } from '@/lib/utils';

/** Booking request (final plan §5.5); slot pre-filled via ?slot=. */
export default async function MahfilBookPage({
  params,
  searchParams,
}: PageProps<'/[locale]/mahfil/book'>) {
  const locale = (await params).locale as Locale;
  const { slot } = await searchParams;
  const slotId = typeof slot === 'string' ? slot : undefined;

  const nav = await getTranslations({ locale, namespace: 'nav' });
  const page = await getTranslations({ locale, namespace: 'bookingPage' });

  const slotMahfil = slotId
    ? await mahfilRepository.bySlotId(slotId)
    : null;
  const slotLabel = slotMahfil
    ? `${pickLocalized(slotMahfil.title, locale)} — ${formatDate(locale, new Date(`${slotMahfil.dateISO}T12:00:00+06:00`))} · ${pickLocalized(slotMahfil.venue, locale)}`
    : undefined;

  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader
        title={page('title')}
        summary={page('summary')}
        breadcrumbs={[
          { label: nav('home'), href: withLocale(locale, '/') },
          { label: nav('mahfil'), href: withLocale(locale, '/mahfil') },
          { label: page('title') },
        ]}
      />
      <div className="max-w-3xl rounded-[20px] border border-sand bg-surface p-6">
        <BookingForm slotId={slotMahfil?.slotId} slotLabel={slotLabel} />
      </div>
    </div>
  );
}
