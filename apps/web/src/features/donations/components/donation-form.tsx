'use client';

/**
 * Donation form — exact port of the template's donateSec() form
 * (fund cards with progress, amount presets, method chips, donor
 * fields, sticky summary ticket). Submission keeps the existing
 * repository flow: createPayment → /donate/pay?order=…
 */
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { FUNDS, METHODS } from '@/lib/template-data';
import { loc, tMoney } from '@/lib/template';
import { Corners } from '@/components/template/primitives';
import { TplIcon } from '@/components/template/tpl-icon';
import { cn, withLocale } from '@/lib/utils';
import { donationRepository } from '../repository';
import { donationSchema, type DonationFormValues } from '../schema';
import { FUND_TO_PURPOSE, PURPOSE_TO_FUND, type FundKey } from '../fund-map';
import type { DonationPurposeId } from '../types';
import { SESSION_KEY } from '@/features/donor-area/session';
import { donorRepository } from '@/features/donor-area/repository';
import { fdsToast } from '@/components/template/toast';
import { API_ENABLED } from '@/lib/api';

const FUND_KEYS = Object.keys(FUNDS) as FundKey[];
const PRESETS = [500, 1000, 5000, 10000];

export function DonationForm({
  initialPurpose,
  initialAmount,
  showProgress = true,
}: {
  initialPurpose?: DonationPurposeId;
  initialAmount?: number;
  /** Fund raised/goal figures — shown only when they come from real data (mock template or a future public endpoint). */
  showProgress?: boolean;
}) {
  const forms = useTranslations('forms');
  const locale = useLocale() as 'bn' | 'en';
  const router = useRouter();
  const L = (v: { bn: string; en: string }) => loc(v, locale);

  const [method, setMethod] = useState<string>(METHODS[0].id);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<DonationFormValues>({
    resolver: zodResolver(donationSchema),
    defaultValues: {
      purpose: FUND_TO_PURPOSE[
        initialPurpose ? PURPOSE_TO_FUND[initialPurpose] : 'yatim'
      ],
      amount: String(initialAmount ?? 1000),
      anonymous: false,
      method: METHODS[0].id,
    },
  });

  const watchedAmount = useWatch({ control, name: 'amount' });
  const watchedPurpose = useWatch({
    control,
    name: 'purpose',
  }) as DonationPurposeId;
  const amountNumber = Number(watchedAmount) || 0;
  const fundKey: FundKey =
    PURPOSE_TO_FUND[watchedPurpose] ?? 'yatim';
  const fund = FUNDS[fundKey];

  // Template prefills donor name/email when signed in.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!localStorage.getItem(SESSION_KEY)) return;
        const me = await donorRepository.me();
        if (cancelled) return;
        setValue('name', me.name[locale]);
      } catch {
        // prefill is best-effort only
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [locale, setValue]);

  const errorText = (code?: string) =>
    code === 'required'
      ? forms('requiredError')
      : code === 'phone'
        ? forms('phoneError')
        : code === 'email'
          ? forms('emailError')
          : code === 'amount'
            ? forms('amountError')
            : undefined;

  async function onValid(values: DonationFormValues) {
    try {
      const { orderId, checkoutUrl } = await donationRepository.createPayment({
        purpose: values.purpose as DonationPurposeId,
        amount: Number(values.amount),
        method,
        anonymous: false,
        name: values.name,
        mobile: values.mobile,
        email: values.email || undefined,
      });
      if (checkoutUrl) {
        // shurjoPay (or dev mock gateway) checkout — full navigation.
        window.location.href = checkoutUrl;
        return;
      }
      router.push(
        withLocale(locale, `/donate/pay?order=${orderId}`),
      );
    } catch {
      fdsToast(
        locale === 'bn'
          ? 'দান তৈরি করা যায়নি — আবার চেষ্টা করুন'
          : 'Could not create the donation — please try again',
        'err',
      );
    }
  }

  const errCls = (msg?: string) =>
    cn(msg && 'err');

  return (
    <form
      id="donate-form"
      data-form="donate"
      noValidate
      onSubmit={(e) => void handleSubmit(onValid)(e)}
      className="grid gap-7 lg:grid-cols-[1.15fr_.85fr]"
    >
      <div className="space-y-6">
        {/* 1. Fund */}
        <div data-reveal>
          <div className="lbl mb-3 !text-[13px]">
            {L({ bn: '১. তহবিল নির্বাচন করুন', en: '1. Choose a fund' })}
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2">
            {FUND_KEYS.map((k) => {
              const v = FUNDS[k];
              const pct = Math.round((v.raised / v.goal) * 100);
              const selected = FUND_TO_PURPOSE[k] === watchedPurpose;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() =>
                    setValue('purpose', FUND_TO_PURPOSE[k], {
                      shouldValidate: true,
                    })
                  }
                  className={cn(
                    'glass card-hover rounded-2xl p-4 text-left transition-all',
                    selected && 'sel-ring',
                  )}
                  data-fund-card={k}
                  aria-pressed={selected}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-xl"
                      style={{
                        background: 'var(--secondary)',
                        border: '1px solid var(--glass-border)',
                        color: 'var(--accent-champagne)',
                      }}
                    >
                      <TplIcon name={v.icon} size={19} />
                    </span>
                    {showProgress ? (
                      <span className={`chip ${v.cat}`}>
                        {locale === 'bn'
                          ? pct
                              .toString()
                              .replace(
                                /\d/g,
                                (d) => '০১২৩৪৫৬৭৮৯'[Number(d)],
                              )
                          : pct}
                        %
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-2.5 text-[14.5px] font-bold">
                    {L(v.name)}
                  </div>
                  <div className="muted mt-1 text-[11.5px] leading-snug">
                    {L(v.desc)}
                  </div>
                  {showProgress ? (
                    <>
                      <div className="bar-track mt-3">
                        <div
                          className={`bar-fill ${v.bar}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="muted mt-1.5 flex justify-between text-[10.5px]">
                        <span>{tMoney(locale, v.raised)}</span>
                        <span>
                          {L({ bn: 'লক্ষ্য', en: 'goal' })}{' '}
                          {tMoney(locale, v.goal)}
                        </span>
                      </div>
                    </>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Amount */}
        <div data-reveal>
          <div className="lbl mb-3 !text-[13px]">
            {L({ bn: '২. পরিমাণ (৳)', en: '2. Amount (৳)' })}
          </div>
          <div className="mb-3 grid grid-cols-4 gap-2.5">
            {PRESETS.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() =>
                  setValue('amount', String(a), {
                    shouldValidate: true,
                  })
                }
                className={cn(
                  'btn-soft font-enD !py-3 !text-[15px]',
                  amountNumber === a && 'sel-ring',
                )}
                data-preset={a}
                aria-pressed={amountNumber === a}
              >
                {tMoney(locale, a)}
              </button>
            ))}
          </div>
          <input
            className={cn(
              'inp !text-[16px] font-bold',
              errCls(errorText(errors.amount?.message)),
            )}
            type="number"
            min="10"
            step="1"
            id="don-amount"
            aria-label="amount"
            placeholder={L({
              bn: 'কাস্টম পরিমাণ লিখুন',
              en: 'Enter custom amount',
            })}
            aria-invalid={Boolean(errors.amount)}
            {...register('amount')}
          />
          {errorText(errors.amount?.message) ? (
            <p
              role="alert"
              className="mt-1.5 text-[12px]"
              style={{ color: 'var(--err)' }}
            >
              {errorText(errors.amount?.message)}
            </p>
          ) : null}
        </div>

        {/* 3. Method */}
        <div data-reveal>
          <div className="lbl mb-3 !text-[13px]">
            {L({
              bn: '৩. পেমেন্ট মাধ্যম',
              en: '3. Payment method',
            })}
          </div>
          <div className="flex flex-wrap gap-2.5">
            {METHODS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMethod(m.id);
                  setValue('method', m.id);
                }}
                className={cn(
                  'btn-soft',
                  method === m.id && 'sel-ring',
                )}
                data-method-chip={m.id}
                aria-pressed={method === m.id}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: m.dot }}
                />
                {m.id}
              </button>
            ))}
          </div>
        </div>

        {/* Donor identity */}
        <div className="grid gap-4 sm:grid-cols-2" data-reveal>
          <div>
            <label className="lbl" htmlFor="donate-name">
              {L({ bn: 'দাতার নাম *', en: 'Donor name *' })}
            </label>
            <input
              id="donate-name"
              className={cn(
                'inp',
                errCls(errorText(errors.name?.message)),
              )}
              autoComplete="name"
              placeholder={L({ bn: 'পূর্ণ নাম', en: 'Full name' })}
              aria-invalid={Boolean(errors.name)}
              {...register('name')}
            />
            {errorText(errors.name?.message) ? (
              <p
                role="alert"
                className="mt-1.5 text-[12px]"
                style={{ color: 'var(--err)' }}
              >
                {errorText(errors.name?.message)}
              </p>
            ) : null}
          </div>
          <div>
            <label className="lbl" htmlFor="donate-mobile">
              {L({ bn: 'মোবাইল নম্বর *', en: 'Mobile number *' })}
            </label>
            <input
              id="donate-mobile"
              className={cn(
                'inp',
                errCls(errorText(errors.mobile?.message)),
              )}
              required
              placeholder="01XXXXXXXXX"
              inputMode="tel"
              autoComplete="tel"
              aria-invalid={Boolean(errors.mobile)}
              {...register('mobile')}
            />
            {errorText(errors.mobile?.message) ? (
              <p
                role="alert"
                className="mt-1.5 text-[12px]"
                style={{ color: 'var(--err)' }}
              >
                {errorText(errors.mobile?.message)}
              </p>
            ) : null}
          </div>
          <div className="sm:col-span-2">
            <label className="lbl" htmlFor="donate-email">
              {L({
                bn: 'ইমেইল (ঐচ্ছিক — রসিদ পাঠানো হবে)',
                en: 'Email (optional — receipt will be sent)',
              })}
            </label>
            <input
              id="donate-email"
              className={cn(
                'inp',
                errCls(errorText(errors.email?.message)),
              )}
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
              {...register('email')}
            />
            {errorText(errors.email?.message) ? (
              <p
                role="alert"
                className="mt-1.5 text-[12px]"
                style={{ color: 'var(--err)' }}
              >
                {errorText(errors.email?.message)}
              </p>
            ) : null}
          </div>
        </div>

        {!API_ENABLED ? (
          <div
            className="glass-soft muted flex gap-2.5 rounded-2xl p-4 text-[12px]"
            data-reveal
          >
            <TplIcon name="info" size={16} className="mt-0.5 flex-none" />
            <span>
              {L({
                bn: 'ডেমো দান — প্রকৃত অর্থ কর্তন হয় না।',
                en: 'Demo donation — no real payment is taken.',
              })}
            </span>
          </div>
        ) : null}
      </div>

      {/* Summary ticket */}
      <div
        className="glass relative h-fit rounded-3xl p-6 lg:sticky lg:top-24"
        data-reveal
      >
        <Corners />
        <h3 className="flex items-center gap-2 text-[16px] font-bold">
          <TplIcon name="heart" size={17} className="gold-text" />{' '}
          {L({ bn: 'দানের সারসংক্ষেপ', en: 'Donation Summary' })}
        </h3>
        <div className="hairline my-4" />
        <div className="space-y-3 text-[13.5px]">
          <div className="flex justify-between gap-3">
            <span className="muted">
              {L({ bn: 'তহবিল', en: 'Fund' })}
            </span>
            <span className="text-right font-bold" data-sum="fund">
              {L(fund.name)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="muted">
              {L({ bn: 'পরিমাণ', en: 'Amount' })}
            </span>
            <span className="gold-text text-lg font-bold" data-sum="amount">
              {tMoney(locale, amountNumber)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="muted">
              {L({ bn: 'মাধ্যম', en: 'Method' })}
            </span>
            <span className="font-bold" data-sum="method">
              {method}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="muted">
              {L({ bn: 'প্রসেসিং ফি', en: 'Processing fee' })}
            </span>
            <span className="font-bold" style={{ color: 'var(--ok)' }}>
              {L({
                bn: '৳০ (ফাউন্ডেশন বহন করে)',
                en: '৳0 (borne by foundation)',
              })}
            </span>
          </div>
        </div>
        <div className="ticket-perf my-5" />
        <div className="flex items-center justify-between">
          <span className="font-bold">
            {L({ bn: 'সর্বমোট', en: 'Total' })}
          </span>
          <span
            className="gold-grad font-enD text-2xl font-bold"
            data-sum="total"
          >
            {tMoney(locale, amountNumber)}
          </span>
        </div>
        <button
          type="submit"
          form="donate-form"
          disabled={isSubmitting}
          className="btn-gold mt-5 w-full !py-3.5 text-[15px]"
        >
          {isSubmitting ? (
            <span className="spin-load" aria-hidden="true" />
          ) : null}
          {L({
            bn: 'পেমেন্টে এগিয়ে যান',
            en: 'Proceed to Payment',
          })}
        </button>
        <div className="muted mt-4 flex items-center justify-center gap-4 text-[10.5px]">
          <span className="inline-flex items-center gap-1">
            <TplIcon name="check" size={12} />{' '}
            {L({
              bn: 'নিবন্ধিত ফাউন্ডেশন S-12345/2003',
              en: 'Registered foundation S-12345/2003',
            })}
          </span>
        </div>
        <div className="muted mt-1.5 flex items-center justify-center gap-1.5 text-[10.5px]">
          <TplIcon name="info" size={12} />
          <span>
            {L({
              bn: 'বার্ষিক নিরীক্ষিত হিসাব প্রকাশিত হয়',
              en: 'Audited accounts published annually',
            })}
          </span>
        </div>
      </div>
    </form>
  );
}
