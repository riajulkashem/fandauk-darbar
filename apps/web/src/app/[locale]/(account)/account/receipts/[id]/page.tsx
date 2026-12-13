import { Suspense } from 'react';
import { ReceiptView } from '@/features/donor-area/components/receipt-view';
import type { Locale } from '@/i18n/routing';

/** Printable receipt (final plan §5.14): shell chrome is print:hidden. */
export default async function ReceiptPage({
  params,
}: PageProps<'/[locale]/account/receipts/[id]'>) {
  const { id } = await params;
  const locale = (await params).locale as Locale;

  return (
    <div className="shell py-10 sm:py-14">
      <Suspense fallback={null}>
        <ReceiptView id={id} locale={locale} />
      </Suspense>
    </div>
  );
}
