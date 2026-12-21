'use client';

/**
 * Why client: interactive form. Sample submit in the UI phase (no network);
 * phase 3 wires it to the API through the activities repository.
 */
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  FormField,
  fieldErrorClass,
  fieldInputClass,
} from '@/components/ui/form-field';
import { cn } from '@/lib/utils';
import { AppSelect } from '@/components/ui/app-select';
import { API_ENABLED, apiJson } from '@/lib/api';
import {
  safarRegistrationSchema,
  type SafarRegistrationFormValues,
} from '../schema';

export interface SafarOption {
  id: string;
  label: string;
}

export function SafarRegistrationForm({
  trips,
  initialTrip,
}: {
  trips: SafarOption[];
  initialTrip?: string;
}) {
  const t = useTranslations('forms');
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SafarRegistrationFormValues>({
    resolver: zodResolver(safarRegistrationSchema),
    defaultValues: { trip: initialTrip ?? '' },
  });

  const errorText = (code?: string) =>
    code === 'required'
      ? t('requiredError')
      : code === 'phone'
        ? t('phoneError')
        : code === 'positive'
          ? t('positiveError')
          : undefined;

  if (submitted) {
    return (
      <div className="rounded-[20px] border border-success/40 bg-success/5 p-6">
        <h3 className="font-display text-xl font-semibold text-primary">
          {t('successTitle')}
        </h3>
        <p className="mt-2 text-text/75">{t('safarSuccess')}</p>
        <Button
          variant="ghost"
          className="mt-4 -ml-3"
          onClick={() => {
            reset();
            setSubmitted(false);
          }}
        >
          {t('sendAnother')}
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
          setSubmitted(true); // bot trap
          return;
        }
        void handleSubmit(async (values) => {
          if (API_ENABLED) {
            try {
              await apiJson('/api/v1/safar/registrations/', {
                method: 'POST',
                body: JSON.stringify({
                  trip_slug: values.trip,
                  name: values.name,
                  mobile: values.phone,
                  email: values.email || '',
                  party_size: values.partySize ? Number(values.partySize) : 0,
                  note: '',
                }),
              });
            } catch {
              setSubmitError(true);
              return;
            }
          }
          setSubmitError(false);
          setSubmitted(true);
        })(e);
      }}
      className="space-y-5"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label={t('name')} htmlFor="safar-name" error={errorText(errors.name?.message)}>
          <input id="safar-name" autoComplete="name" className={cn(fieldInputClass, fieldErrorClass(errorText(errors.name?.message)))} aria-invalid={Boolean(errors.name)} {...register('name')} />
        </FormField>

        <FormField label={t('phone')} htmlFor="safar-phone" error={errorText(errors.phone?.message)}>
          <input id="safar-phone" type="tel" autoComplete="tel" inputMode="tel" className={cn(fieldInputClass, fieldErrorClass(errorText(errors.phone?.message)))} aria-invalid={Boolean(errors.phone)} {...register('phone')} />
        </FormField>

        <FormField label={t('email')} htmlFor="safar-email" error={errorText(errors.email?.message)}>
          <input id="safar-email" type="email" autoComplete="email" dir="ltr" className={cn(fieldInputClass, fieldErrorClass(errorText(errors.email?.message)))} aria-invalid={Boolean(errors.email)} {...register('email')} />
        </FormField>

        <FormField label={t('trip')} htmlFor="safar-trip" error={errorText(errors.trip?.message)}>
          <Controller
            control={control}
            name="trip"
            render={({ field }) => (
              <AppSelect
                id="safar-trip"
                value={field.value}
                onChange={field.onChange}
                invalid={Boolean(errorText(errors.trip?.message))}
                placeholder="—"
                options={trips.map((trip) => ({ value: trip.id, label: trip.label }))}
              />
            )}
          />
        </FormField>

        <FormField label={t('partySize')} htmlFor="safar-party" error={errorText(errors.partySize?.message)}>
          <input id="safar-party" type="text" inputMode="numeric" defaultValue="0" className={cn(fieldInputClass, fieldErrorClass(errorText(errors.partySize?.message)))} aria-invalid={Boolean(errors.partySize)} {...register('partySize')} />
        </FormField>
      </div>

      <div className="sr-only" aria-hidden="true">
        <label>
          {t('websiteField')}
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {submitError ? (
        <p role="alert" className="text-sm text-red-600">
          {t('submitError')}
        </p>
      ) : null}
      <Button type="submit" variant="primary">
        {t('submit')}
      </Button>
    </form>
  );
}
