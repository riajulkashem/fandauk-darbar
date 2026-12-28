'use client';

/**
 * Donation receipt ticket — exact port of the template's ticketHTML()
 * (docs/design/reference-template.html).
 */
import type { Locale } from '@/i18n/routing';
import { FUNDS } from '@/lib/template-data';
import { loc, tFmtDate, tMoney } from '@/lib/template';
import { Corners } from '@/components/template/primitives';
import { QrSvg } from '@/components/template/art';
import { TplIcon } from '@/components/template/tpl-icon';
import { fdsCopyText } from '@/components/template/toast';
import {
  methodLabel,
  PURPOSE_LABELS,
  statusLabel,
  type FundKey,
} from '../fund-map';
import type { DonationPurposeId } from '../types';

export interface TicketData {
  id: string;
  dateISO: string;
  fund: FundKey;
  /** Purpose-specific fund label wins over the template fund name. */
  purpose?: DonationPurposeId;
  method: string;
  amount: number;
  donor: string;
  status: string;
}

export function DonationTicket({
  data,
  locale,
  showActions = false,
}: {
  data: TicketData;
  locale: Locale;
  showActions?: boolean;
}) {
  const L = (v: { bn: string; en: string }) => loc(v, locale);
  return (
    <div
      className="glass relative overflow-hidden rounded-3xl"
      style={{
        background:
          'linear-gradient(150deg,var(--glass-bg),rgba(11,59,40,.5))',
      }}
    >
      <Corners />
      <div className="p-6 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{
                background: 'var(--secondary)',
                border: '1px solid var(--accent-gold)',
                color: 'var(--accent-champagne)',
              }}
            >
              <TplIcon name="star" size={19} />
            </span>
            <div>
              <div className="text-[14px] font-bold">
                {L({
                  bn: 'ফান্দাউক দরবার শরীফ',
                  en: 'Fandauk Darbar Sharif',
                })}
              </div>
              <div className="muted text-[10.5px]">
                {L({
                  bn: 'আল-মুজাহিদ সমাজকল্যাণ ফাউন্ডেশন',
                  en: 'Al-Mujahid Social Welfare Foundation',
                })}
              </div>
            </div>
          </div>
          <span className="chip cat-emer">
            <TplIcon name="check" size={12} /> {statusLabel(data.status, locale)}
          </span>
        </div>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="muted text-[10.5px] font-bold">
              {L({ bn: 'রসিদ নং', en: 'Receipt No.' })}
            </div>
            <div className="gold-grad font-enD mt-1 text-2xl font-bold">
              {data.id}
            </div>
            <div className="muted mt-1 text-[12px]">
              {tFmtDate(locale, data.dateISO)}
            </div>
          </div>
          <span className="qr-wrap">
            <QrSvg seed={data.id} size={86} />
          </span>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
          <div>
            <div className="muted text-[10.5px] font-bold">
              {L({ bn: 'দাতা', en: 'Donor' })}
            </div>
            <div className="mt-0.5 font-bold">{data.donor}</div>
          </div>
          <div>
            <div className="muted text-[10.5px] font-bold">
              {L({ bn: 'মাধ্যম', en: 'Method' })}
            </div>
            <div className="mt-0.5 font-bold">{methodLabel(data.method)}</div>
          </div>
          <div className="col-span-2">
            <div className="muted text-[10.5px] font-bold">
              {L({ bn: 'তহবিল', en: 'Fund' })}
            </div>
            <div className="mt-0.5 font-bold">
              {data.purpose
                ? L(PURPOSE_LABELS[data.purpose])
                : L(FUNDS[data.fund].name)}
            </div>
          </div>
        </div>
      </div>
      <div className="ticket-perf mx-6" />
      <div className="flex flex-wrap items-center justify-between gap-4 p-6 pt-5">
        <div>
          <div className="muted text-[10.5px] font-bold">
            {L({ bn: 'দানের পরিমাণ', en: 'Amount Donated' })}
          </div>
          <div className="gold-grad font-enD mt-1 text-4xl font-bold">
            {tMoney(locale, data.amount)}
          </div>
        </div>
        <div
          className={`muted text-right text-[11.5px] italic ${locale === 'bn' ? 'font-bnD' : 'font-serifE'} max-w-[200px]`}
        >
          {L({
            bn: '“জাযাকাল্লাহু খাইরান — আল্লাহ আপনার দান কবুল করুন।”',
            en: '“Jazakallahu khairan — may Allah accept your gift.”',
          })}
        </div>
      </div>
      {showActions ? (
        <div className="flex flex-wrap gap-2.5 px-6 pb-6">
          <button
            className="btn-line !py-2.5 text-[13px]"
            onClick={() => fdsCopyText(data.id, locale)}
          >
            <TplIcon name="copy" size={14} />{' '}
            {L({ bn: 'আইডি কপি', en: 'Copy ID' })}
          </button>
        </div>
      ) : null}
    </div>
  );
}
