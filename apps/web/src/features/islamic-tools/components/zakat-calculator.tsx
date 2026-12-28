'use client';

/**
 * Zakat panel — exact port of the template's zakatPanel/computeZakat:
 * cash/gold/silver/business/receivables/debt fields + silver rate,
 * nisab 612.36g silver, 2.5% due, send-to-donation action.
 */
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Locale } from '@/i18n/routing';
import { loc, tMoney } from '@/lib/template';
import { TplIcon } from '@/components/template/tpl-icon';
import { fdsToast } from '@/components/template/toast';
import { withLocale } from '@/lib/utils';

const FIELDS: Array<{
  key: string;
  label: { bn: string; en: string };
  def: number;
}> = [
  {
    key: 'cash',
    label: { bn: 'নগদ ও ব্যাংক জমা (৳)', en: 'Cash & bank balance (৳)' },
    def: 50000,
  },
  {
    key: 'gold',
    label: { bn: 'স্বর্ণের বাজারমূল্য (৳)', en: 'Gold market value (৳)' },
    def: 120000,
  },
  {
    key: 'silver',
    label: { bn: 'রুপার বাজারমূল্য (৳)', en: 'Silver market value (৳)' },
    def: 15000,
  },
  {
    key: 'biz',
    label: {
      bn: 'ব্যবসায়িক পণ্য ও বিনিয়োগ (৳)',
      en: 'Business stock & investments (৳)',
    },
    def: 80000,
  },
  {
    key: 'recv',
    label: {
      bn: 'পাওনা (ফেরতযোগ্য আশা করা যায়) (৳)',
      en: 'Receivables (expected recoverable) (৳)',
    },
    def: 10000,
  },
  {
    key: 'debt',
    label: {
      bn: 'দেনা ও তাৎক্ষণিক খরচ (বিয়োগ) (৳)',
      en: 'Debts & immediate expenses (deduct) (৳)',
    },
    def: 25000,
  },
];

export function ZakatCalculator({
  locale,
  silverRate,
}: {
  locale: Locale;
  /** Admin-configurable silver price per gram (settings.nisab). */
  silverRate?: number;
}) {
  const L = (v: { bn: string; en: string }) => loc(v, locale);
  const router = useRouter();
  const defaultRate = silverRate ?? 0;
  const [values, setValues] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = { rate: defaultRate };
    FIELDS.forEach((f) => {
      init[f.key] = f.def;
    });
    return init;
  });

  const get = (k: string) => Math.max(0, values[k] || 0);
  const rate = get('rate') || defaultRate;
  const nisab = 612.36 * rate;
  const net =
    get('cash') +
    get('gold') +
    get('silver') +
    get('biz') +
    get('recv') -
    get('debt');
  const eligible = net >= nisab;
  const due = eligible ? Math.round(net * 0.025) : 0;

  const set = (k: string, v: number) =>
    setValues((prev) => ({ ...prev, [k]: v }));

  const send = () => {
    if (due > 0) {
      fdsToast(
        L({
          bn: `যাকাত ${tMoney(locale, due)} দান ফর্মে পাঠানো হয়েছে`,
          en: `Zakat ${tMoney(locale, due)} sent to the donation form`,
        }),
        'ok',
      );
      router.push(
        withLocale(locale, `/donate?purpose=orphanage&amount=${due}`),
      );
    } else {
      fdsToast(
        L({
          bn: 'প্রদেয় যাকাত নেই — নিসাব যাচাই করুন',
          en: 'No Zakat due — check nisab',
        }),
        'warn',
      );
    }
  };

  const reset = () => {
    const init: Record<string, number> = { rate: values.rate || defaultRate };
    FIELDS.forEach((f) => {
      init[f.key] = 0;
    });
    setValues(init);
  };

  if (!silverRate) {
    return (
      <div>
        <div className="mb-1 text-[16px] font-bold">
          {L({ bn: 'যাকাত ক্যালকুলেটর (২.৫%)', en: 'Zakat Calculator (2.5%)' })}
        </div>
        <p className="muted text-[13px]">
          {L({
            bn: 'নিসাবের হার এখনো প্রকাশ করা হয়নি। দয়া করে পরে আবার দেখুন।',
            en: 'Nisab rates have not been published yet. Please check back later.',
          })}
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-1 text-[16px] font-bold">
        {L({
          bn: 'যাকাত ক্যালকুলেটর (২.৫%)',
          en: 'Zakat Calculator (2.5%)',
        })}
      </div>
      <div className="muted mb-5 text-[12px]">
        {L({
          bn: 'নিসাব: ৬১২.৩৬ গ্রাম রুপার মূল্য। নিসাবের বেশি সম্পদ এক চন্দ্রবর্ষ ধরে থাকলে যাকাত ফরজ।',
          en: 'Nisab: value of 612.36g of silver. Zakat is due on wealth held above nisab for one lunar year.',
        })}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <div key={f.key}>
            <label className="lbl" htmlFor={`zakat-${f.key}`}>
              {L(f.label)}
            </label>
            <input
              className="inp"
              id={`zakat-${f.key}`}
              type="number"
              min="0"
              value={values[f.key] ?? 0}
              onChange={(e) => set(f.key, Number(e.target.value) || 0)}
            />
          </div>
        ))}
        <div>
          <label className="lbl" htmlFor="zakat-rate">
            {L({
              bn: 'রুপার দর প্রতি গ্রাম (৳)',
              en: 'Silver rate per gram (৳)',
            })}
          </label>
          <input
            className="inp"
            id="zakat-rate"
            type="number"
            min="1"
            value={values.rate ?? defaultRate}
            onChange={(e) => set('rate', Number(e.target.value) || 0)}
          />
        </div>
      </div>

      <div className="glass-soft mt-6 rounded-2xl p-5">
        <div className="flex justify-between text-[13px]">
          <span className="muted">
            {L({ bn: 'নিসাব সীমা', en: 'Nisab threshold' })}
          </span>
          <span className="font-bold" id="zk-nisab">
            {tMoney(locale, Math.round(nisab))}
          </span>
        </div>
        <div className="mt-2 flex justify-between text-[13px]">
          <span className="muted">
            {L({
              bn: 'যাকাতযোগ্য নিট সম্পদ',
              en: 'Net zakatable wealth',
            })}
          </span>
          <span className="font-bold" id="zk-net">
            {tMoney(locale, Math.max(0, net))}
          </span>
        </div>
        <div className="hairline my-3.5" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="muted text-[12px] font-bold">
              {L({ bn: 'প্রদেয় যাকাত (২.৫%)', en: 'Zakat due (2.5%)' })}
            </div>
            <div
              className="gold-grad font-enD mt-1 text-3xl font-bold"
              id="zk-due"
            >
              {tMoney(locale, due)}
            </div>
          </div>
          <span
            id="zk-eligible"
            className={`chip ${eligible ? 'cat-emer' : 'cat-amber'}`}
          >
            {eligible
              ? L({
                  bn: 'নিসাব অতিক্রান্ত — যাকাত ফরজ',
                  en: 'Above nisab — Zakat is due',
                })
              : L({
                  bn: 'নিসাবের নিচে — যাকাত ফরজ নয়',
                  en: 'Below nisab — no Zakat due',
                })}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button className="btn-gold flex-1" onClick={send}>
            <TplIcon name="send" size={16} />{' '}
            {L({
              bn: 'এই যাকাত দান ফর্মে পাঠান',
              en: 'Send this Zakat to donation',
            })}
          </button>
          <button className="btn-soft" onClick={reset}>
            <TplIcon name="reset" size={15} />{' '}
            {L({ bn: 'রিসেট', en: 'Reset' })}
          </button>
        </div>
      </div>
    </div>
  );
}
