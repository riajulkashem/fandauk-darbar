'use client';

/**
 * Payment result — exact port of the template's resultView()
 * (burst check + ticket + action row). Status always comes from
 * repository.verifyPayment — never from URL parameters.
 */
import { use, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { loc } from '@/lib/template';
import { Corners, RouteHeader, dispCls } from '@/components/template/primitives';
import { TplIcon } from '@/components/template/tpl-icon';
import { withLocale } from '@/lib/utils';
import { donationRepository } from '../repository';
import { PURPOSE_TO_FUND } from '../fund-map';
import { DonationTicket } from './donation-ticket';

export function PaymentResult() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('order');
  const locale = useLocale() as 'bn' | 'en';
  const t = useTranslations('resultPage');
  const L = (v: { bn: string; en: string }) => loc(v, locale);

  const [orderPromise] = useState(() =>
    orderId
      ? donationRepository.verifyPayment(orderId)
      : Promise.resolve(null),
  );
  const order = use(orderPromise);

  const homeHref = withLocale(locale, '/');
  const donateHref = withLocale(locale, '/donate');

  const emptyCard = (
    icon: string,
    title: string,
    text: string,
    action: React.ReactNode,
  ) => (
    <>
      <RouteHeader
        locale={locale}
        homeHref={homeHref}
        kicker={L({ bn: 'দান', en: 'Donate' })}
        title={L({ bn: 'ফলাফল', en: 'Result' })}
      />
      <div className="mx-auto max-w-xl px-4 pb-20">
        <div className="glass relative rounded-3xl p-10 text-center">
          <Corners />
          <span className="gold-text">
            <TplIcon name={icon} size={36} className="mx-auto" />
          </span>
          <h2 className="mt-4 text-xl font-bold">{title}</h2>
          <p className="muted mt-3">{text}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            {action}
          </div>
        </div>
      </div>
    </>
  );

  if (!order) {
    return emptyCard(
      'info',
      t('notFoundTitle'),
      t('notFoundText'),
      <Link href={donateHref} className="btn-gold">
        <TplIcon name="heart" size={16} />{' '}
        {L({ bn: 'দান করুন', en: 'Donate' })}
      </Link>,
    );
  }

  if (order.status === 'pending') {
    return emptyCard(
      'clock',
      t('pendingTitle'),
      t('pendingText'),
      <>
        <button
          className="btn-gold"
          onClick={() => window.location.reload()}
        >
          <TplIcon name="check" size={16} /> {t('retryVerify')}
        </button>
        <Link href={donateHref} className="btn-soft">
          {L({ bn: 'আবার দান করুন', en: 'Donate Again' })}
        </Link>
      </>,
    );
  }

  if (order.status !== 'success') {
    const failed = order.status === 'failed';
    return emptyCard(
      failed ? 'warn' : 'info',
      failed ? t('failedTitle') : t('cancelledTitle'),
      failed ? t('failedText') : t('cancelledText'),
      <Link href={donateHref} className="btn-gold">
        <TplIcon name="heart" size={16} />{' '}
        {L({ bn: 'আবার দান করুন', en: 'Donate Again' })}
      </Link>,
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pt-12 pb-20 sm:px-6">
      <div className="mb-8 text-center" id="result-burst">
        <div
          className="inline-flex h-20 w-20 items-center justify-center rounded-full"
          style={{
            background:
              'linear-gradient(135deg,var(--accent-champagne),var(--accent-gold))',
            color: 'var(--gold-ink)',
            boxShadow: '0 0 60px rgba(212,175,55,.5)',
          }}
        >
          <TplIcon name="check" size={38} />
        </div>
        <h1 className={`${dispCls(locale)} mt-5 text-3xl font-bold`}>
          {L({
            bn: 'দান কবুল হয়েছে — জাযাকাল্লাহু খাইরান!',
            en: 'Donation Received — Jazakallahu Khairan!',
          })}
        </h1>
        <p className="muted mt-2 text-[14px]">
          {L({
            bn: 'রসিদটি আপনার দাতা-ইতিহাসে সংরক্ষিত হয়েছে।',
            en: 'The receipt has been saved to your donor history.',
          })}
        </p>
      </div>
      <DonationTicket
        locale={locale}
        showActions
        data={{
          id: order.receiptNo ?? order.id,
          dateISO: order.createdAtISO,
          fund: PURPOSE_TO_FUND[order.purpose],
          purpose: order.purpose,
          method: order.method ?? 'shurjoPay',
          amount: order.amount,
          donor: order.anonymous
            ? L({ bn: 'গোপন দাতা', en: 'Anonymous donor' })
            : (order.donorName ?? '—'),
          status: 'Verified',
        }}
      />
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <Link
          href={withLocale(locale, '/account/donations')}
          className="btn-soft !py-3"
        >
          <TplIcon name="file" size={16} />{' '}
          {L({ bn: 'দানের ইতিহাস', en: 'Donation History' })}
        </Link>
        <Link href={donateHref} className="btn-soft !py-3">
          <TplIcon name="heart" size={16} />{' '}
          {L({ bn: 'আবার দান করুন', en: 'Donate Again' })}
        </Link>
        <Link href={homeHref} className="btn-soft !py-3">
          <TplIcon name="homeI" size={16} />{' '}
          {L({ bn: 'নীড়পাতা', en: 'Home' })}
        </Link>
      </div>
    </div>
  );
}
