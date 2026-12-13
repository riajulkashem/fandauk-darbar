'use client';

/**
 * Why client: form interaction + writing the locally-requested slot
 * (sample-state flip read back by the calendar). Sample submit only —
 * phase 3 posts to the API via the mahfil repository.
 */
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  FormField,
  fieldErrorClass,
  fieldInputClass,
} from '@/components/ui/form-field';
import { cn } from '@/lib/utils';
import { bookingSchema, type BookingFormValues } from '../schema';
import type { MahfilType } from '../types';

const TYPES: MahfilType[] = ['annual', 'monthly', 'weekly', 'other'];
const REQUESTED_SLOTS_KEY = 'darbar-requested-slots';

interface BookingFormProps {
  slotId?: string;
  slotLabel?: string;
}

export function BookingForm({ slotId, slotLabel }: BookingFormProps) {
  const t = useTranslations('bookingPage');
  const types = useTranslations('mahfilPage');
  const forms = useTranslations('forms');
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: { slotId: slotId ?? '' },
  });

  const errorText = (code?: string) =>
    code === 'required'
      ? forms('requiredError')
      : code === 'phone'
        ? forms('phoneError')
        : code === 'positive'
          ? forms('positiveError')
          : undefined;

  function onValid(values: BookingFormValues) {
    if (values.slotId) {
      try {
        const raw = localStorage.getItem(REQUESTED_SLOTS_KEY);
        const slots = new Set<string>(
          raw ? (JSON.parse(raw) as string[]) : [],
        );
        slots.add(values.slotId);
        localStorage.setItem(REQUESTED_SLOTS_KEY, JSON.stringify([...slots]));
      } catch {
        // storage unavailable — submission still succeeds in-page
      }
    }
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="rounded-[20px] border border-success/40 bg-success/5 p-6">
        <h3 className="font-display text-xl font-semibold text-primary">
          {t('successTitle')}
        </h3>
        <p className="mt-2 text-text/75">{t('successText')}</p>
        <Button
          variant="ghost"
          className="mt-4 -ml-3"
          onClick={() => {
            reset();
            setSubmitted(false);
          }}
        >
          {forms('sendAnother')}
        </Button>
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        const fd = new FormData(e.currentTarget);
        if (String(fd.get('website') ?? '').trim()) {
          setSubmitted(true); // bot trap: pretend success, store nothing
          return;
        }
        void handleSubmit(onValid)(e);
      }}
      className="space-y-5"
    >
      <input type="hidden" {...register('slotId')} />
      <p className="rounded-2xl border border-sand bg-mint-soft/60 px-4 py-3 text-text/75">
        <span className="font-medium text-primary">{t('slotLabel')}: </span>
        {slotLabel ?? t('noSlot')}
      </p>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label={forms('name')} htmlFor="booking-name" error={errorText(errors.name?.message)}>
          <input id="booking-name" autoComplete="name" className={cn(fieldInputClass, fieldErrorClass(errorText(errors.name?.message)))} aria-invalid={Boolean(errors.name)} {...register('name')} />
        </FormField>

        <FormField label={forms('phone')} htmlFor="booking-mobile" error={errorText(errors.mobile?.message)}>
          <input id="booking-mobile" type="tel" autoComplete="tel" inputMode="tel" className={cn(fieldInputClass, fieldErrorClass(errorText(errors.mobile?.message)))} aria-invalid={Boolean(errors.mobile)} {...register('mobile')} />
        </FormField>

        <FormField label={t('village')} htmlFor="booking-village" error={errorText(errors.village?.message)}>
          <input id="booking-village" className={cn(fieldInputClass, fieldErrorClass(errorText(errors.village?.message)))} aria-invalid={Boolean(errors.village)} {...register('village')} />
        </FormField>

        <FormField label={t('union')} htmlFor="booking-union">
          <input id="booking-union" className={fieldInputClass} {...register('union')} />
        </FormField>

        <FormField label={t('upazila')} htmlFor="booking-upazila">
          <input id="booking-upazila" className={fieldInputClass} {...register('upazila')} />
        </FormField>

        <FormField label={t('district')} htmlFor="booking-district" error={errorText(errors.district?.message)}>
          <input id="booking-district" className={cn(fieldInputClass, fieldErrorClass(errorText(errors.district?.message)))} aria-invalid={Boolean(errors.district)} {...register('district')} />
        </FormField>

        <FormField label={t('preferredDate')} htmlFor="booking-preferred" error={errorText(errors.preferredDate?.message)}>
          <input id="booking-preferred" type="date" className={cn(fieldInputClass, fieldErrorClass(errorText(errors.preferredDate?.message)))} aria-invalid={Boolean(errors.preferredDate)} {...register('preferredDate')} />
        </FormField>

        <FormField label={t('alternateDate')} htmlFor="booking-alternate">
          <input id="booking-alternate" type="date" className={fieldInputClass} {...register('alternateDate')} />
        </FormField>

        <FormField label={t('eventType')} htmlFor="booking-event-type" error={errorText(errors.eventType?.message)}>
          <select id="booking-event-type" defaultValue="" className={cn(fieldInputClass, fieldErrorClass(errorText(errors.eventType?.message)))} aria-invalid={Boolean(errors.eventType)} {...register('eventType')}>
            <option value="" disabled>—</option>
            {TYPES.map((type) => (
              <option key={type} value={type}>{types(`types.${type}`)}</option>
            ))}
          </select>
        </FormField>

        <FormField label={t('attendance')} htmlFor="booking-attendance" error={errorText(errors.expectedAttendance?.message)}>
          <input id="booking-attendance" type="text" inputMode="numeric" className={cn(fieldInputClass, fieldErrorClass(errorText(errors.expectedAttendance?.message)))} aria-invalid={Boolean(errors.expectedAttendance)} {...register('expectedAttendance')} />
        </FormField>
      </div>

      <FormField label={t('note')} htmlFor="booking-note">
        <textarea id="booking-note" rows={4} className={fieldInputClass} {...register('note')} />
      </FormField>

      {/* Honeypot — hidden from people, obvious to bots. */}
      <div className="sr-only" aria-hidden="true">
        <label>
          {forms('websiteField')}
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <Button type="submit" variant="primary">
        {t('submit')}
      </Button>
    </form>
  );
}
