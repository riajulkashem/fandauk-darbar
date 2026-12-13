'use client';

/**
 * Why client: reads the order via repository.verifyPayment (the only
 * trusted status source — URL params are never believed, final plan §5.6).
 */
import { use, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { formatDate, formatMoney } from '@/lib/format';
import { withLocale } from '@/lib/utils';
import { donationRepository } from '../repository';

function ReceiptRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 py-2">
      <dt className="text-text/60">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}

export function PaymentResult() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('order');
  const locale = useLocale() as 'bn' | 'en';
  const t = useTranslations('resultPage');
  const nav = useTranslations('nav');
  const purposes = useTranslations('donations.purposes');
  const donate = useTranslations('donatePage');

  const [orderPromise] = useState(() =>
    orderId ? donationRepository.verifyPayment(orderId) : Promise.resolve(null),
  );
  const order = use(orderPromise);

  const donateHref = withLocale(locale, '/donate');
  const homeHref = withLocale(locale, '/');

  if (!order) {
    return (
      <div className="max-w-xl rounded-[20px] border border-sand bg-surface p-6">
        <h2 className="font-display text-xl font-semibold text-primary">
          {t('notFoundTitle')}
        </h2>
        <p className="mt-2 text-text/70">{t('notFoundText')}</p>
        <Button href={donateHref} variant="accent" className="mt-5">
          {t('donateAgain')}
        </Button>
      </div>
    );
  }

  if (order.status === 'pending') {
    return (
      <div className="max-w-xl rounded-[20px] border border-sand bg-surface p-6">
        <h2 className="font-display text-xl font-semibold text-primary">
          {t('pendingTitle')}
        </h2>
        <p className="mt-2 text-text/70">{t('pendingText')}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button
            variant="primary"
            onClick={() => window.location.reload()}
          >
            {t('retryVerify')}
          </Button>
          <Button href={donateHref} variant="ghost">
            {t('donateAgain')}
          </Button>
        </div>
      </div>
    );
  }

  if (order.status === 'success') {
    return (
      <div className="max-w-xl rounded-[20px] border border-sand bg-surface p-6">
        <h2 className="font-display text-2xl font-semibold text-primary">
          {t('successTitle')}
        </h2>
        <dl className="mt-5 divide-y divide-sand/70">
          {order.receiptNo ? (
            <ReceiptRow label={t('receiptLabel')} value={order.receiptNo} />
          ) : null}
          <ReceiptRow
            label={t('dateLabel')}
            value={formatDate(locale, new Date(order.createdAtISO))}
          />
          <ReceiptRow
            label={donate('purposeLabel')}
            value={purposes(order.purpose)}
          />
          <ReceiptRow
            label={donate('amountLabel')}
            value={`৳${formatMoney(locale, order.amount)}`}
          />
          <ReceiptRow
            label={donate('donorTitle')}
            value={
              order.anonymous
                ? t('anonymousLabel')
                : (order.donorName ?? '—')
            }
          />
        </dl>
        {order.mobile ? (
          <p className="mt-4 text-text/70">{t('receiptPhoneNote')}</p>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-3">
          <Button href={donateHref} variant="accent">
            {t('donateAgain')}
          </Button>
          <Button href={homeHref} variant="ghost">
            {nav('home')}
          </Button>
        </div>
      </div>
    );
  }

  const failed = order.status === 'failed';
  return (
    <div className="max-w-xl rounded-[20px] border border-sand bg-surface p-6">
      <h2 className="font-display text-xl font-semibold text-primary">
        {failed ? t('failedTitle') : t('cancelledTitle')}
      </h2>
      <p className="mt-2 text-text/70">
        {failed ? t('failedText') : t('cancelledText')}
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button href={donateHref} variant="accent">
          {t('donateAgain')}
        </Button>
        <Button href={homeHref} variant="ghost">
          {nav('home')}
        </Button>
      </div>
    </div>
  );
}
