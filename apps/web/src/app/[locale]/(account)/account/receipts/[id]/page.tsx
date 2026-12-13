import { Suspense } from 'react';
import { ReceiptView } from '@/features/donor-area/components/receipt-view';
import type { Locale } from '@/i18n/routing';

/** Receipt (template ticketHTML as a page). */
export default async function ReceiptPage({
  params,
}: PageProps<'/[locale]/account/receipts/[id]'>) {
  const { id } = await params;
  const locale = (await params).locale as Locale;

  return (
    <Suspense fallback={null}>
      <ReceiptView id={id} locale={locale} />
    </Suspense>
  );
}
