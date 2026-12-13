'use client';

/**
 * Why client: form interaction + creating the payment via the repository
 * (mock now, backend in phase 3) and redirecting to the gateway.
 * Calm flow — no animation beyond state changes (final plan §1/§5.6).
 */
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  FormField,
  fieldErrorClass,
  fieldInputClass,
} from '@/components/ui/form-field';
import { formatMoney } from '@/lib/format';
import { cn, withLocale } from '@/lib/utils';
import { donationRepository } from '../repository';
import { donationSchema, type DonationFormValues } from '../schema';
import type {
  BankDetails,
  DonationPurposeId,
} from '../types';

const AMOUNT_PRESETS = [100, 500, 1000, 5000];

interface DonationFormProps {
  purposeIds: DonationPurposeId[];
  initialPurpose?: DonationPurposeId;
  bankDetails: BankDetails;
}

function CopyTextButton({ value }: { value: string }) {
  const t = useTranslations('donatePage');
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        } catch {
          // clipboard unavailable — value stays visible to copy manually
        }
      }}
    >
      {copied ? t('copied') : t('copy')}
    </Button>
  );
}

export function DonationForm({
  purposeIds,
  initialPurpose,
  bankDetails,
}: DonationFormProps) {
  const t = useTranslations('donatePage');
  const purposes = useTranslations('donations.purposes');
  const forms = useTranslations('forms');
  const common = useTranslations('common');
  const locale = useLocale();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<DonationFormValues>({
    resolver: zodResolver(donationSchema),
    defaultValues: {
      purpose: initialPurpose ?? purposeIds[0] ?? 'general',
      amount: '500',
      anonymous: false,
    },
  });

  const watchedAmount = useWatch({ control, name: 'amount' });
  const watchedPurpose = useWatch({ control, name: 'purpose' });
  const amountNumber = Number(watchedAmount) || 0;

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
    const { orderId } = await donationRepository.createPayment({
      purpose: values.purpose as DonationPurposeId,
      amount: Number(values.amount),
      anonymous: values.anonymous,
      name: values.name,
      mobile: values.mobile,
      email: values.email,
    });
    router.push(withLocale(locale as 'bn' | 'en', `/donate/pay?order=${orderId}`));
  }

  const bankRows = [
    { label: t('bankName'), value: bankDetails.bankName[locale as 'bn' | 'en'] },
    { label: t('accountName'), value: bankDetails.accountName[locale as 'bn' | 'en'] },
    { label: t('accountNo'), value: bankDetails.accountNo },
    { label: t('branch'), value: bankDetails.branch[locale as 'bn' | 'en'] },
  ];

  return (
    <form
      noValidate
      onSubmit={(e) => void handleSubmit(onValid)(e)}
      className="space-y-7"
    >
      {/* Purpose */}
      <fieldset>
        <legend className="mb-3 font-medium text-primary">
          {t('purposeLabel')}
        </legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {purposeIds.map((purpose) => (
            <label key={purpose} className="cursor-pointer">
              <input
                type="radio"
                value={purpose}
                className="peer sr-only"
                {...register('purpose')}
              />
              <span className="flex min-h-11 items-center justify-center rounded-[20px] border border-sand bg-surface px-3 py-2 text-center text-sm font-medium peer-checked:border-primary peer-checked:bg-mint-soft peer-checked:ring-1 peer-checked:ring-primary">
                {purposes(purpose)}
              </span>
            </label>
          ))}
        </div>
        {errorText(errors.purpose?.message) ? (
          <p role="alert" className="mt-2 text-sm font-medium text-danger">
            {errorText(errors.purpose?.message)}
          </p>
        ) : null}
      </fieldset>

      {/* Amount */}
      <FormField
        label={t('amountLabel')}
        htmlFor="donate-amount"
        error={errorText(errors.amount?.message)}
      >
        <div className="flex flex-wrap gap-2">
          {AMOUNT_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() =>
                setValue('amount', String(preset), { shouldValidate: true })
              }
              aria-pressed={watchedAmount === String(preset)}
              className={cn(
                'inline-flex min-h-11 items-center rounded-full border px-4 font-medium tabular-nums',
                watchedAmount === String(preset)
                  ? 'border-primary bg-primary text-white'
                  : 'border-sand bg-surface hover:border-primary/40',
              )}
            >
              ৳{formatMoney(locale as 'bn' | 'en', preset)}
            </button>
          ))}
        </div>
        <input
          id="donate-amount"
          type="text"
          inputMode="numeric"
          placeholder={t('customAmount')}
          className={cn(
            fieldInputClass,
            'mt-3 tabular-nums',
            fieldErrorClass(errorText(errors.amount?.message)),
          )}
          aria-invalid={Boolean(errors.amount)}
          {...register('amount')}
        />
      </FormField>

      {/* Donor identity (optional) */}
      <fieldset>
        <legend className="mb-3 font-medium text-primary">
          {t('donorTitle')}
        </legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label={forms('name')} htmlFor="donate-name">
            <input id="donate-name" autoComplete="name" className={fieldInputClass} {...register('name')} />
          </FormField>
          <FormField label={forms('phone')} htmlFor="donate-mobile" error={errorText(errors.mobile?.message)}>
            <input id="donate-mobile" type="tel" autoComplete="tel" inputMode="tel" className={cn(fieldInputClass, fieldErrorClass(errorText(errors.mobile?.message)))} aria-invalid={Boolean(errors.mobile)} {...register('mobile')} />
          </FormField>
        </div>
        <div className="mt-5">
          <FormField label={t('emailLabel')} htmlFor="donate-email" error={errorText(errors.email?.message)}>
            <input id="donate-email" type="email" autoComplete="email" className={cn(fieldInputClass, fieldErrorClass(errorText(errors.email?.message)))} aria-invalid={Boolean(errors.email)} {...register('email')} />
          </FormField>
        </div>
        <label className="mt-5 flex min-h-11 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            className="h-5 w-5 accent-[#0e4d3a]"
            {...register('anonymous')}
          />
          <span className="font-medium">{t('anonymous')}</span>
        </label>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-text/60">
          <ShieldCheck aria-hidden="true" className="h-4 w-4 text-primary" />
          {t('privacyLine')}
        </p>
      </fieldset>

      {/* Review row */}
      <p className="flex items-center justify-between border-y border-dashed border-sand py-3 text-lg">
        <span className="text-text/70">{t('reviewLabel')}</span>
        <strong className="tabular-nums text-primary">
          ৳{formatMoney(locale as 'bn' | 'en', amountNumber)}
          {watchedPurpose ? (
            <span className="font-normal text-text/60">
              {' '}
              — {purposes(watchedPurpose as DonationPurposeId)}
            </span>
          ) : null}
        </strong>
      </p>

      <Button
        type="submit"
        variant="accent"
        size="lg"
        disabled={isSubmitting}
      >
        {t('submit')}
      </Button>

      {/* Bank transfer alternative */}
      <details className="rounded-[20px] border border-sand bg-surface p-5">
        <summary className="min-h-11 cursor-pointer font-medium text-primary">
          {t('bankTitle')}
          {bankDetails.verify ? (
            <span
              data-verify
              className="ml-2 inline-flex items-center rounded-full bg-marigold-soft px-2 py-0.5 align-middle text-xs font-medium text-accent-ink"
            >
              {common('verifyTag')}
            </span>
          ) : null}
        </summary>
        <dl className="mt-4 space-y-3">
          {bankRows.map((row) => (
            <div key={row.label} className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <dt className="text-sm text-text/55">{row.label}</dt>
                <dd className="font-medium tabular-nums">{row.value}</dd>
              </div>
              <CopyTextButton value={row.value} />
            </div>
          ))}
        </dl>
      </details>
    </form>
  );
}
