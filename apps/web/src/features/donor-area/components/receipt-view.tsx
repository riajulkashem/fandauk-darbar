'use client';

/**
 * Receipt page — renders the template ticket (ticketHTML) for the
 * record; falls back to a template-styled empty card.
 */
import { use, useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { loc } from '@/lib/template';
import { Corners } from '@/components/template/primitives';
import { TplIcon } from '@/components/template/tpl-icon';
import { DonationTicket, type TicketData } from '@/features/donations/components/donation-ticket';
import { PURPOSE_TO_FUND } from '@/features/donations/fund-map';
import { withLocale } from '@/lib/utils';
import { API_ENABLED, apiFetch } from '@/lib/api';
import { fdsToast } from '@/components/template/toast';
import { donorRepository } from '../repository';
import type { Locale } from '@/i18n/routing';

export function ReceiptView({ id, locale }: { id: string; locale: Locale }) {
  const locNow = useLocale() as Locale;
  void locNow;
  const [donationsPromise] = useState(() => donorRepository.donations());
  const [mePromise] = useState(() => donorRepository.me());
  const records = use(donationsPromise);
  const me = use(mePromise);
  const L = (v: { bn: string; en: string }) => loc(v, locale);

  const record = records.find(
    (r) => r.id === id || r.receiptNo === id,
  );

  if (!record) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-12 pb-20">
        <div className="glass relative rounded-3xl p-10 text-center">
          <Corners />
          <span className="gold-text">
            <TplIcon name="info" size={36} className="mx-auto" />
          </span>
          <p className="muted mt-4">
            {L({
              bn: 'রসিদ পাওয়া যায়নি',
              en: 'Receipt not found',
            })}
          </p>
          <Link
            href={withLocale(locale, '/account/donations')}
            className="btn-gold mt-6"
          >
            <TplIcon name="heart" size={16} />{' '}
            {L({ bn: 'দানের ইতিহাস', en: 'Donation History' })}
          </Link>
        </div>
      </div>
    );
  }

  const data: TicketData = {
    id: record.receiptNo,
    dateISO: record.dateISO,
    fund: PURPOSE_TO_FUND[record.purpose],
    method: record.method ?? 'bKash Merchant',
    amount: record.amount,
    donor: record.donor ?? me.name[locale],
    status: 'Verified',
  };

  return (
    <div className="mx-auto max-w-2xl px-4 pt-12 pb-20 sm:px-6 print:max-w-none print:pt-0">
      <DonationTicket data={data} locale={locale} showActions />
      <div className="mt-4 flex justify-center print:hidden">
        <button
          type="button"
          className="btn-line"
          onClick={async () => {
            if (!API_ENABLED) {
              fdsToast(
                locale === 'bn'
                  ? 'ডেমো মোড — API চালু করলে PDF ডাউনলোড হবে'
                  : 'Demo mode — enable the API to download the PDF',
                'info',
              );
              return;
            }
            try {
              const res = await apiFetch(
                `/api/v1/donations/donations/${record.id}/receipt-pdf/`,
              );
              if (!res.ok) throw new Error('pdf failed');
              const blob = await res.blob();
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `receipt-${record.receiptNo}.pdf`;
              a.click();
              URL.revokeObjectURL(url);
            } catch {
              fdsToast('API error', 'err');
            }
          }}
        >
          <TplIcon name="dl" size={16} />{' '}
          {L({ bn: 'PDF ডাউনলোড', en: 'Download PDF' })}
        </button>
      </div>
    </div>
  );
}
