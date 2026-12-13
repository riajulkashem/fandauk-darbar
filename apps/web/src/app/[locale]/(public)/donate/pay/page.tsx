import { Suspense } from 'react';
import { MockGateway } from '@/features/donations/components/mock-gateway';

/** Payment confirmation (template payView). */
export default function DonatePayPage() {
  return (
    <Suspense fallback={null}>
      <MockGateway />
    </Suspense>
  );
}
