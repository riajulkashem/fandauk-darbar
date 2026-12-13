'use client';

/**
 * Why client: reads the order, simulates gateway outcomes via the
 * repository, then routes to the result page. Development mock only —
 * the real gateway redirect/verification happens in the backend.
 */
import { use, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { formatMoney } from '@/lib/format';
import { withLocale } from '@/lib/utils';
import { donationRepository } from '../repository';
import type { PaymentStatus } from '../types';

export function MockGateway() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('order');
  const locale = useLocale() as 'bn' | 'en';
  const router = useRouter();
  const t = useTranslations('payPage');
  const result = useTranslations('resultPage');
  const purposes = useTranslations('donations.purposes');

  const [orderPromise] = useState(() =>
    orderId ? donationRepository.verifyPayment(orderId) : Promise.resolve(null),
  );
  const order = use(orderPromise);

  if (!order) {
    return (
      <div className="max-w-xl rounded-[20px] border border-sand bg-surface p-6">
        <h2 className="font-display text-xl font-semibold text-primary">
          {result('notFoundTitle')}
        </h2>
        <p className="mt-2 text-text/70">{result('notFoundText')}</p>
      </div>
    );
  }

  const currentOrder = order;

  async function choose(outcome: Exclude<PaymentStatus, 'pending'> | 'view') {
    if (outcome !== 'view') {
      await donationRepository.setOutcome(currentOrder.id, outcome);
    }
    router.push(withLocale(locale, `/donate/result?order=${currentOrder.id}`));
  }

  return (
    <div className="max-w-xl rounded-[20px] border border-sand bg-surface p-6">
      <dl className="space-y-2">
        <div className="flex justify-between">
          <dt className="text-text/60">{purposes(order.purpose)}</dt>
          <dd className="font-semibold tabular-nums text-primary">
            ৳{formatMoney(locale, order.amount)}
          </dd>
        </div>
      </dl>
      <p className="mt-4 text-sm text-text/60">{t('devNote')}</p>
      <div className="mt-6 flex flex-col gap-3">
        <Button variant="primary" onClick={() => void choose('success')}>
          {t('successBtn')}
        </Button>
        <Button variant="outline" onClick={() => void choose('failed')}>
          {t('failBtn')}
        </Button>
        <Button variant="ghost" onClick={() => void choose('cancelled')}>
          {t('cancelBtn')}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => void choose('view')}>
          {t('viewResult')}
        </Button>
      </div>
    </div>
  );
}
