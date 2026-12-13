import { Suspense } from 'react';
import { PaymentResult } from '@/features/donations/components/payment-result';

/** Payment result (template resultView); status is repository-verified. */
export default function DonateResultPage() {
  return (
    <Suspense fallback={null}>
      <PaymentResult />
    </Suspense>
  );
}
