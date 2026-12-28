'use client';

/**
 * Payment step — template payView(): two glass cards (official
 * account box + demo confirm). Confirming runs the existing mock
 * outcome → result page (repository-verified).
 */
import { use, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale } from 'next-intl';
import { FUNDS, METHODS } from '@/lib/template-data';
import { loc, tMoney } from '@/lib/template';
import { Corners, RouteHeader } from '@/components/template/primitives';
import { TplIcon } from '@/components/template/tpl-icon';
import { fdsCopyText, fdsToast } from '@/components/template/toast';
import { API_ENABLED } from '@/lib/api';
import { withLocale } from '@/lib/utils';
import { donationRepository } from '../repository';
import { PURPOSE_TO_FUND } from '../fund-map';

const STEPS = [
  {
    bn: 'shurjoPay চেকআউটে এগিয়ে যান',
    en: 'Proceed to the shurjoPay checkout',
  },
  {
    bn: 'সেখানে বিকাশ, নগদ, রকেট, কার্ড বা ব্যাংক থেকে পছন্দের মাধ্যম বেছে নিন',
    en: 'Choose bKash, Nagad, Rocket, card or bank there',
  },
  {
    bn: 'পেমেন্ট সম্পন্ন করুন — ডেমোতে নিচের বোতামে নিশ্চিত করুন',
    en: 'Complete the payment — in this demo, confirm with the button below',
  },
];

export function MockGateway() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('order');
  const locale = useLocale() as 'bn' | 'en';
  const router = useRouter();
  const L = (v: { bn: string; en: string }) => loc(v, locale);
  const [processing, setProcessing] = useState(false);

  const [orderPromise] = useState(() =>
    orderId
      ? donationRepository.verifyPayment(orderId)
      : Promise.resolve(null),
  );
  const order = use(orderPromise);

  const homeHref = withLocale(locale, '/');
  const donateHref = withLocale(locale, '/donate');

  if (!order) {
    return (
      <>
        <RouteHeader
          locale={locale}
          homeHref={homeHref}
          kicker={L({ bn: 'দান', en: 'Donate' })}
          title={L({ bn: 'পেমেন্ট', en: 'Payment' })}
        />
        <div className="mx-auto max-w-xl px-4 pb-20">
          <div className="glass relative rounded-3xl p-10 text-center">
            <Corners />
            <span className="gold-text">
              <TplIcon name="info" size={36} className="mx-auto" />
            </span>
            <p className="muted mt-4">
              {L({
                bn: 'কোনো অপেক্ষমাণ দান নেই। প্রথমে তহবিল ও পরিমাণ নির্বাচন করুন।',
                en: 'No pending donation. Choose a fund and amount first.',
              })}
            </p>
            <Link href={donateHref} className="btn-gold mt-6">
              <TplIcon name="heart" size={16} />{' '}
              {L({
                bn: 'দান ফর্মে যান',
                en: 'Go to donation form',
              })}
            </Link>
          </div>
        </div>
      </>
    );
  }

  // API mode: this page must never offer a demo confirm. Payment runs
  // on shurjoPay; send the donor to the server-verified result view.
  if (API_ENABLED) {
    return (
      <>
        <RouteHeader
          locale={locale}
          homeHref={homeHref}
          kicker={L({ bn: 'দান • ধাপ ২/৩', en: 'Donate • Step 2/3' })}
          title={L({ bn: 'পেমেন্ট প্রক্রিয়াধীন', en: 'Payment in progress' })}
          sub={L({
            bn: 'আপনার পেমেন্ট shurjoPay-এর মাধ্যমে যাচাই হচ্ছে। যাচাই সম্পন্ন হলে রসিদ দেখতে পাবেন।',
            en: 'Your payment is being verified via shurjoPay. Your receipt will appear once verification completes.',
          })}
        />
        <div className="mx-auto max-w-xl px-4 pb-20">
          <div className="glass relative rounded-3xl p-8 text-center">
            <Corners />
            <p className="muted text-[13px]">
              {L({
                bn: 'পেমেন্ট সম্পন্ন করা হয়ে থাকলে কিছুক্ষণ পর অবস্থা দেখুন।',
                en: 'If you have completed payment, check the status in a moment.',
              })}
            </p>
            <Link
              href={withLocale(locale, `/donate/result?order=${order.id}`)}
              className="btn-gold mt-6"
            >
              <TplIcon name="check" size={16} />{' '}
              {L({ bn: 'পেমেন্টের অবস্থা দেখুন', en: 'Check payment status' })}
            </Link>
          </div>
        </div>
      </>
    );
  }

  const fundKey = PURPOSE_TO_FUND[order.purpose];
  const fund = FUNDS[fundKey];
  const method =
    METHODS.find(
      (m) =>
        m.id === order.method ||
        (order.method &&
          m.id.toLowerCase().includes(order.method.toLowerCase())),
    ) ?? null;

  async function confirm() {
    if (processing) return;
    setProcessing(true);
    try {
      await donationRepository.setOutcome(order!.id, 'success');
    } catch {
      setProcessing(false);
      fdsToast(
        locale === 'bn'
          ? 'পেমেন্ট নিশ্চিত করা যায়নি — আবার চেষ্টা করুন'
          : 'Could not confirm the payment — please try again',
        'err',
      );
      return;
    }
    router.push(
      withLocale(locale, `/donate/result?order=${order!.id}`),
    );
  }

  return (
    <>
      <RouteHeader
        locale={locale}
        homeHref={homeHref}
        kicker={L({ bn: 'দান • ধাপ ২/৩', en: 'Donate • Step 2/3' })}
        title={L({
          bn: 'পেমেন্ট নিশ্চিত করুন',
          en: 'Confirm Payment',
        })}
        sub={L({
          bn: 'নিচের অফিসিয়াল অ্যাকাউন্টে পাঠিয়ে (অথবা ডেমোতে সরাসরি) নিশ্চিত করুন।',
          en: 'Send to the official account below (or confirm directly in this demo).',
        })}
      />
      <div className="mx-auto grid max-w-5xl gap-6 px-4 pb-20 sm:px-6 lg:grid-cols-2">
        <div className="glass relative h-fit rounded-3xl p-6 sm:p-7">
          <Corners />
          <div className="flex items-center justify-between">
            <span className="chip cat-gold">{L(fund.name)}</span>
            <span className="chip">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: method?.dot }}
              />
              {method?.id ?? order.method ?? '—'}
            </span>
          </div>
          <div className="my-7 text-center">
            <div className="muted text-[12px] font-bold">
              {L({ bn: 'প্রদেয় পরিমাণ', en: 'Amount Due' })}
            </div>
            <div className="gold-grad font-enD mt-2 text-5xl font-bold">
              {tMoney(locale, order.amount)}
            </div>
            <div className="muted mt-2 text-[12px]">
              {order.donorName ?? '—'} • {order.mobile ?? '—'}
            </div>
          </div>
          {!API_ENABLED && method ? (
          <div
            className="rounded-2xl p-4"
            style={{
              background: 'var(--secondary)',
              border: '1px solid var(--glass-border)',
            }}
          >
            <div className="muted text-[11px] font-bold">
              {L({ bn: 'অফিসিয়াল অ্যাকাউন্ট', en: 'Official Account' })} —{' '}
              {method.id}
            </div>
            <div className="mt-2 flex items-center justify-between gap-3">
              <span
                className="gold-text font-enD text-xl font-bold"
                dir="ltr"
              >
                {method.acct}
              </span>
              {method.id !== 'shurjoPay' ? (
                <button
                  className="icon-btn"
                  onClick={() => fdsCopyText(method.acct, locale)}
                  aria-label="copy account"
                >
                  <TplIcon name="copy" size={15} />
                </button>
              ) : null}
            </div>
            <div className="muted mt-1 text-[11.5px]">
              {L(method.type)}
            </div>
          </div>
          ) : null}
          <ol className="muted mt-4 space-y-2 text-[12.5px]">
            {STEPS.map((s, i) => (
              <li key={i} className="flex gap-2.5">
                <span
                  className="flex h-5 w-5 flex-none items-center justify-center rounded-full text-[10px] font-bold"
                  style={{
                    border: '1px solid var(--accent-gold)',
                    color: 'var(--accent-champagne)',
                  }}
                >
                  {locale === 'bn'
                    ? String(i + 1).replace(
                        /\d/g,
                        (d) => '০১২৩৪৫৬৭৮৯'[Number(d)],
                      )
                    : i + 1}
                </span>
                {L(s)}
              </li>
            ))}
          </ol>
        </div>

        <div className="glass relative h-fit rounded-3xl p-6 sm:p-7">
          <Corners />
          <div className="glass-soft muted flex gap-2 rounded-xl p-3.5 text-[11.5px]">
            <TplIcon name="warn" size={15} className="mt-0.5 flex-none" />
            <span>
              {L({
                bn: 'ডেমো দান — প্রকৃত অর্থ কর্তন হয় না।',
                en: 'Demo donation — no real payment is taken.',
              })}
            </span>
          </div>
          <button
            className="btn-gold mt-5 w-full !py-4 text-[15px]"
            onClick={() => void confirm()}
            disabled={processing}
            id="pay-btn"
          >
            {processing ? (
              <span className="spin-load" aria-hidden="true" />
            ) : (
              <TplIcon name="check" size={18} />
            )}{' '}
            {L({ bn: 'পেমেন্ট নিশ্চিত করুন', en: 'Confirm Payment' })} —{' '}
            {tMoney(locale, order.amount)}
          </button>
          <Link href={donateHref} className="btn-soft mt-2.5 w-full">
            <TplIcon name="arrL" size={15} />{' '}
            {L({ bn: 'ফর্মে ফিরে যান', en: 'Back to form' })}
          </Link>
        </div>
      </div>
    </>
  );
}
