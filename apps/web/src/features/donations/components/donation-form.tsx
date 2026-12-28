'use client';

/**
 * Donation form — exact port of the template's donateSec() form
 * (fund cards with progress, amount presets, donor fields, sticky
 * summary ticket). Payment always goes via the single shurjoPay
 * gateway — no method picker (the template's bKash/Nagad chips were
 * labels only and never changed the gateway). Submission keeps the existing
 * repository flow: createPayment → /donate/pay?order=…
 */
import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { FUNDS } from '@/lib/template-data';
import { loc, tMoney } from '@/lib/template';
import { Corners } from '@/components/template/primitives';
import { TplIcon } from '@/components/template/tpl-icon';
import { cn, withLocale } from '@/lib/utils';
import { donationRepository } from '../repository';
import { donationSchema, type DonationFormValues } from '../schema';
import {
  type DonateFundArt,
  type DonateFundCard,
  type DonatePaymentMethod,
  type DonationPurposeId,
} from '../types';
import { SESSION_KEY } from '@/features/donor-area/session';
import { donorRepository } from '@/features/donor-area/repository';
import { fdsToast } from '@/components/template/toast';
import { API_ENABLED } from '@/lib/api';

const PRESETS = [500, 1000, 5000, 10000];

/** Fund-card art key → chip/bar tone classes + card icon. */
const ART: Record<DonateFundArt, { icon: string; cat: string; bar: string }> = {
  heart: { icon: 'heart', cat: 'cat-rose', bar: 'bar-rose' },
  book: { icon: 'book', cat: 'cat-gold', bar: 'bar-gold' },
  med: { icon: 'med', cat: 'cat-emer', bar: 'bar-emer' },
  users: { icon: 'users', cat: 'cat-sky', bar: 'bar-sky' },
};

/** Template funds as doc cards — fallback when no CMS doc is passed
 *  (carries the mock-demo raised figures). */
const TEMPLATE_CARDS: DonateFundCard[] = [  {
    purpose: 'orphanage',
    fundCode: 'yatim',
    name: FUNDS.yatim.name,
    desc: FUNDS.yatim.desc,
    goal: FUNDS.yatim.goal,
    art: 'heart',
    raised: FUNDS.yatim.raised,
  },
  {
    purpose: 'alia',
    fundCode: 'madrasah',
    name: FUNDS.madrasah.name,
    desc: FUNDS.madrasah.desc,
    goal: FUNDS.madrasah.goal,
    art: 'book',
    raised: FUNDS.madrasah.raised,
  },
  {
    purpose: 'general',
    fundCode: 'medical',
    name: FUNDS.medical.name,
    desc: FUNDS.medical.desc,
    goal: FUNDS.medical.goal,
    art: 'med',
    raised: FUNDS.medical.raised,
  },
  {
    purpose: 'mahfil',
    fundCode: 'mahfil',
    name: FUNDS.mahfil.name,
    desc: FUNDS.mahfil.desc,
    goal: FUNDS.mahfil.goal,
    art: 'users',
    raised: FUNDS.mahfil.raised,
  },
];

/** The only gateway. bKash/Nagad/Rocket/card are chosen inside the
 *  shurjoPay checkout — there is no method choice on this form, and
 *  the backend always initiates shurjoPay regardless. */
const PAYMENT_METHOD = 'shurjoPay';

export function DonationForm({
  initialPurpose,
  initialAmount,
  initialProjectCode,
  initialTripCode,
  funds,
  raisedByFund,
}: {
  initialPurpose?: DonationPurposeId;
  initialAmount?: number;
  initialProjectCode?: string;
  initialTripCode?: string;
  /** CMS fund cards (donate_section doc); template funds as fallback. */
  funds?: DonateFundCard[];
  /** @deprecated CMS payment chips (donate_section doc) — ignored.
   *  Legacy docs list bKash/Nagad/Rocket/bank/SSLCommerz chips; payment
   *  always goes through the single shurjoPay gateway. Kept in the
   *  props type so existing callers don't break. */
  methods?: DonatePaymentMethod[];
  /** Real raised figures (public-totals balances) keyed by fund code —
   *  progress renders only from these (or mock-demo figures). */
  raisedByFund?: Record<string, number>;
}) {
  const forms = useTranslations('forms');
  const locale = useLocale() as 'bn' | 'en';
  const router = useRouter();
  const L = (v: { bn: string; en: string }) => loc(v, locale);

  // API mode: never resurrect template fund cards (fake raised/goal
  // figures). Empty CMS funds -> empty state below.
  const cards: DonateFundCard[] = funds?.length
    ? funds
    : API_ENABLED
      ? []
      : TEMPLATE_CARDS;
  const method = PAYMENT_METHOD;

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<DonationFormValues>({
    resolver: zodResolver(donationSchema),
    defaultValues: {
      purpose:
        (initialPurpose && cards.some((c) => c.purpose === initialPurpose)
          ? initialPurpose
          : cards[0]?.purpose) ?? 'orphanage',
      amount: String(initialAmount ?? 1000),
      anonymous: false,
      method: PAYMENT_METHOD,
    },
  });

  const watchedAmount = useWatch({ control, name: 'amount' });
  const watchedPurpose = useWatch({
    control,
    name: 'purpose',
  }) as DonationPurposeId;
  const amountNumber = Number(watchedAmount) || 0;
  const selectedCard: DonateFundCard =
    cards.find((c) => c.purpose === watchedPurpose) ?? cards[0];

  // Template prefills donor name/email when signed in.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!localStorage.getItem(SESSION_KEY)) return;
        const me = await donorRepository.me();
        if (cancelled) return;
        // Accounts without a linked donor profile (e.g. staff) get an
        // empty name — don't blank a name the visitor already typed.
        if (me.name[locale]) setValue('name', me.name[locale]);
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
        purpose: initialTripCode ? 'safar' : (values.purpose as DonationPurposeId),
        projectCode: initialProjectCode,
        tripCode: initialTripCode,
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

  if (!cards.length) {
    return (
      <div className="glass-soft muted rounded-2xl p-6 text-center text-[13px]" data-reveal>
        {L({
          bn: 'দানের তহবিল এখনো প্রকাশ করা হয়নি। অনুগ্রহ করে পরে আবার দেখুন।',
          en: 'Donation funds have not been published yet. Please check back later.',
        })}
      </div>
    );
  }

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
            {cards.map((card) => {
              const art = ART[card.art];
              const raised = raisedByFund?.[card.fundCode] ?? card.raised;
              const pct =
                raised !== undefined && card.goal > 0
                  ? Math.min(100, Math.round((raised / card.goal) * 100))
                  : null;
              const selected = card.purpose === watchedPurpose;
              return (
                <button
                  key={`${card.purpose}-${card.fundCode}`}
                  type="button"
                  onClick={() =>
                    setValue('purpose', card.purpose, {
                      shouldValidate: true,
                    })
                  }
                  className={cn(
                    'glass card-hover rounded-2xl p-4 text-left transition-all',
                    selected && 'sel-ring',
                  )}
                  data-fund-card={card.fundCode}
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
                      <TplIcon name={art.icon} size={19} />
                    </span>
                    {pct !== null ? (
                      <span className={`chip ${art.cat}`}>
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
                    {L(card.name)}
                  </div>
                  <div className="muted mt-1 text-[11.5px] leading-snug">
                    {L(card.desc)}
                  </div>
                  {pct !== null ? (
                    <>
                      <div className="bar-track mt-3">
                        <div
                          className={`bar-fill ${art.bar}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="muted mt-1.5 flex justify-between text-[10.5px]">
                        <span>{tMoney(locale, raised ?? 0)}</span>
                        <span>
                          {L({ bn: 'লক্ষ্য', en: 'goal' })}{' '}
                          {tMoney(locale, card.goal)}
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
            aria-label={L({ bn: 'পরিমাণ', en: 'amount' })}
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

        {/* 3. Method — single gateway; the instrument (bKash/Nagad/
            Rocket/card/bank) is chosen inside the shurjoPay checkout. */}
        <div data-reveal>
          <div className="lbl mb-3 !text-[13px]">
            {L({
              bn: '৩. পেমেন্ট মাধ্যম',
              en: '3. Payment method',
            })}
          </div>
          <div className="glass-soft flex gap-2.5 rounded-2xl p-4 text-[12.5px]">
            <TplIcon name="info" size={16} className="mt-0.5 flex-none" />
            <span>
              {L({
                bn: 'পেমেন্ট হবে shurjoPay-এর মাধ্যমে। পরের ধাপে shurjoPay চেকআউটে গিয়ে বিকাশ, নগদ, রকেট, কার্ড বা ব্যাংক — পছন্দের মাধ্যমটি বেছে নিন।',
                en: 'Payment is processed via shurjoPay. On the next step, choose bKash, Nagad, Rocket, card or bank inside the shurjoPay checkout.',
              })}
            </span>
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
              {L(selectedCard.name)}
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
      </div>
    </form>
  );
}
