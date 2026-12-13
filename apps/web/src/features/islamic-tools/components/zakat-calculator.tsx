'use client';

/**
 * Why client: live calculation as amounts are typed (final plan §6).
 * Math lives in the pure calculateZakat function (unit-tested).
 */
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import {
  FormField,
  fieldErrorClass,
  fieldInputClass,
} from '@/components/ui/form-field';
import type { Locale } from '@/i18n/routing';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { zakatSchema, type ZakatFormValues } from '../zakat-schema';
import { calculateZakat } from '../zakat';
import type { NisabRates } from '../types';

interface ZakatCalculatorProps {
  rates: NisabRates;
  updatedOnLabel: string;
  locale: Locale;
}

function money(locale: Locale, value: number): string {
  return `৳${formatMoney(locale, Math.round(value))}`;
}

export function ZakatCalculator({
  rates,
  updatedOnLabel,
  locale,
}: ZakatCalculatorProps) {
  const t = useTranslations('zakatPage');
  const forms = useTranslations('forms');
  const common = useTranslations('common');

  const {
    register,
    control,
    formState: { errors },
  } = useForm<ZakatFormValues>({
    resolver: zodResolver(zakatSchema),
    defaultValues: {
      cash: '',
      goldGrams: '',
      silverGrams: '',
      otherAssets: '',
      liabilities: '',
    },
  });

  const values = useWatch({ control });
  const num = (v?: string) => {
    const n = Number(v ?? 0);
    return Number.isFinite(n) ? n : 0;
  };
  const result = calculateZakat(
    {
      cash: num(values.cash),
      goldGrams: num(values.goldGrams),
      silverGrams: num(values.silverGrams),
      otherAssets: num(values.otherAssets),
      liabilities: num(values.liabilities),
    },
    rates,
  );

  const fields = [
    { key: 'cash', label: t('cash') },
    { key: 'goldGrams', label: t('gold') },
    { key: 'silverGrams', label: t('silver') },
    { key: 'otherAssets', label: t('assets') },
    { key: 'liabilities', label: t('liabilities') },
  ] as const;

  const resultRows = [
    { label: t('goldValue'), value: money(locale, result.goldValue) },
    { label: t('silverValue'), value: money(locale, result.silverValue) },
    { label: t('grossLabel'), value: money(locale, result.grossAssets) },
    { label: t('netLabel'), value: money(locale, result.netAssets) },
    { label: t('nisabLabel'), value: money(locale, result.silverThreshold) },
    { label: t('nisabGoldLabel'), value: money(locale, result.goldThreshold) },
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <form noValidate onSubmit={(e) => e.preventDefault()} className="space-y-5">
        {fields.map((field) => {
          const error = errors[field.key]?.message;
          const errorText = error ? forms('positiveError') : undefined;
          return (
            <FormField
              key={field.key}
              label={field.label}
              htmlFor={`zakat-${field.key}`}
              error={errorText}
            >
              <input
                id={`zakat-${field.key}`}
                type="text"
                inputMode="decimal"
                className={cn(
                  fieldInputClass,
                  'tabular-nums',
                  fieldErrorClass(errorText),
                )}
                aria-invalid={Boolean(error)}
                {...register(field.key)}
              />
            </FormField>
          );
        })}
        <p className="text-sm text-text/55">
          {t('updatedOn')}: {updatedOnLabel}
          {rates.verify ? (
            <span
              data-verify
              className="ml-2 inline-flex items-center rounded-full bg-marigold-soft px-2 py-0.5 align-middle text-xs font-medium text-accent-ink"
            >
              {common('verifyTag')}
            </span>
          ) : null}
        </p>
        <p className="text-sm text-text/60">{t('scholarNote')}</p>
      </form>

      <section
        aria-label={t('resultTitle')}
        className="h-fit rounded-[20px] border border-sand bg-mint-soft/60 p-6"
      >
        <h2 className="font-display text-xl font-semibold text-primary">
          {t('resultTitle')}
        </h2>
        <dl className="mt-4 divide-y divide-sand/70">
          {resultRows.map((row) => (
            <div key={row.label} className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-text/65">{row.label}</dt>
              <dd className="font-medium tabular-nums">{row.value}</dd>
            </div>
          ))}
        </dl>
        {result.meetsNisab ? (
          <p className="mt-5 border-t border-dashed border-sand pt-4 text-lg">
            <span className="text-text/70">{t('dueLabel')}: </span>
            <strong className="font-display text-2xl tabular-nums text-primary">
              {money(locale, result.zakatDue)}
            </strong>
          </p>
        ) : (
          <p className="mt-5 border-t border-dashed border-sand pt-4 font-medium text-accent-ink">
            {t('belowNisab')}
          </p>
        )}
      </section>
    </div>
  );
}
