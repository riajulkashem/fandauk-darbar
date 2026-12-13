'use client';

/**
 * Why client: the record may be a just-completed mock order that only
 * exists in this browser's storage (repository resolves both sources).
 * Print styles live on the card + print:hidden shell (final plan §5.14).
 */
import { use, useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import type { Locale } from '@/i18n/routing';
import { formatDate, formatMoney } from '@/lib/format';
import { pickLocalized, withLocale } from '@/lib/utils';
import { donorRepository } from '../repository';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 py-2.5">
      <dt className="text-text/60">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}

export function ReceiptView({ id, locale }: { id: string; locale: Locale }) {
  const t = useTranslations('donorPage');
  const result = useTranslations('resultPage');
  const site = useTranslations('site');
  const purposes = useTranslations('donations.purposes');
  const donate = useTranslations('donatePage');

  const [donationsPromise] = useState(() => donorRepository.donations());
  const [mePromise] = useState(() => donorRepository.me());
  const records = use(donationsPromise);
  const me = use(mePromise);
  const record = records.find((r) => r.id === id);

  if (!record) {
    return (
      <div className="mx-auto max-w-xl rounded-[20px] border border-sand bg-surface p-6">
        <h2 className="font-display text-xl font-semibold text-primary">
          {result('notFoundTitle')}
        </h2>
        <p className="mt-2 text-text/70">{result('notFoundText')}</p>
      </div>
    );
  }

  return (
    <>
      <div className="mx-auto max-w-xl rounded-[20px] border border-sand bg-surface p-6 print:border-0 print:shadow-none sm:p-8">
        <Image
          src="/logo-mark.png"
          alt=""
          width={512}
          height={215}
          className="mx-auto h-16 w-auto print:h-14"
        />
        <p className="mt-2 text-center font-display text-2xl font-bold text-primary">
          {site('name')}
        </p>
        <p className="mt-1 text-center text-text/60">{t('receiptTitle')}</p>
        <dl className="mt-6 divide-y divide-sand/70 border-y border-dashed border-sand py-2">
          <Row label={result('receiptLabel')} value={record.receiptNo} />
          <Row
            label={result('dateLabel')}
            value={formatDate(locale, new Date(`${record.dateISO}T12:00:00+06:00`))}
          />
          <Row label={donate('purposeLabel')} value={purposes(record.purpose)} />
          <Row
            label={donate('amountLabel')}
            value={`৳${formatMoney(locale, record.amount)}`}
          />
          <Row label={donate('donorTitle')} value={pickLocalized(me.name, locale)} />
        </dl>
      </div>
      <div className="mx-auto mt-6 flex max-w-xl flex-wrap gap-3 print:hidden">
        <Button variant="outline" onClick={() => window.print()}>
          {t('print')}
        </Button>
        <Button
          href={withLocale(locale, '/account/donations')}
          variant="ghost"
        >
          {t('donationsTitle')}
        </Button>
      </div>
    </>
  );
}
