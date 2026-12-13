'use client';

/**
 * Why client: history merges seeded records with this device's successful
 * mock orders (repository resolves both; server sees only the seed).
 */
import { use, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { PatternDivider } from '@/components/ui/pattern-divider';
import type { Locale } from '@/i18n/routing';
import { formatDate, formatMoney } from '@/lib/format';
import { withLocale } from '@/lib/utils';
import { donorRepository } from '../repository';

export function AccountDonations({ locale }: { locale: Locale }) {
  const t = useTranslations('donorPage');
  const purposes = useTranslations('donations.purposes');
  const [promise] = useState(() => donorRepository.donations());
  const records = use(promise);

  if (records.length === 0) {
    return (
      <div className="max-w-2xl py-10 text-center">
        <PatternDivider className="mx-auto max-w-xs" />
        <p className="mt-6 text-text/70">{t('emptyText')}</p>
        <Button
          href={withLocale(locale, '/donate')}
          variant="accent"
          className="mt-5"
        >
          {t('donationsTitle')}
        </Button>
      </div>
    );
  }

  const receiptHref = (id: string) =>
    withLocale(locale, `/account/receipts/${id}`);

  return (
    <>
      {/* Phones: cards (final plan §5.14) */}
      <ul className="space-y-3 sm:hidden">
        {records.map((record) => (
          <li
            key={record.id}
            className="rounded-[20px] border border-sand bg-surface p-4"
          >
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-medium text-primary">
                {purposes(record.purpose)}
              </span>
              <span className="font-semibold tabular-nums">
                ৳{formatMoney(locale, record.amount)}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-sm text-text/60">
              <span>{formatDate(locale, new Date(`${record.dateISO}T12:00:00+06:00`))}</span>
              <Link
                href={receiptHref(record.id)}
                className="font-medium text-primary underline decoration-sand underline-offset-4 hover:decoration-accent"
              >
                {record.receiptNo}
              </Link>
            </div>
          </li>
        ))}
      </ul>

      {/* Wider screens: table */}
      <div className="hidden overflow-x-auto rounded-[20px] border border-sand bg-surface sm:block">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-sand text-text/60">
              <th scope="col" className="px-5 py-3 font-medium">{t('dateCol')}</th>
              <th scope="col" className="px-5 py-3 font-medium">{t('purposeCol')}</th>
              <th scope="col" className="px-5 py-3 font-medium">{t('amountCol')}</th>
              <th scope="col" className="px-5 py-3 font-medium">{t('receiptCol')}</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.id} className="border-b border-sand/60 last:border-b-0">
                <td className="px-5 py-3 tabular-nums">
                  {formatDate(locale, new Date(`${record.dateISO}T12:00:00+06:00`))}
                </td>
                <td className="px-5 py-3">{purposes(record.purpose)}</td>
                <td className="px-5 py-3 font-medium tabular-nums">
                  ৳{formatMoney(locale, record.amount)}
                </td>
                <td className="px-5 py-3">
                  <Link
                    href={receiptHref(record.id)}
                    className="font-medium text-primary underline decoration-sand underline-offset-4 hover:decoration-accent"
                  >
                    {record.receiptNo}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
