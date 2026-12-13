'use client';

import { useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  FormField,
  fieldErrorClass,
  fieldInputClass,
} from '@/components/ui/form-field';
import { cn } from '@/lib/utils';

export interface SafarOption {
  id: string;
  label: string;
}

/**
 * Safar registration request — sample submit in the UI phase;
 * phase 3 wires it to the API. Honeypot field silently traps bots.
 */
export function SafarRegistrationForm({ trips }: { trips: SafarOption[] }) {
  const t = useTranslations('forms');
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    phone?: string;
    trip?: string;
  }>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (String(formData.get('website') ?? '').trim()) {
      setSubmitted(true);
      return;
    }
    const name = String(formData.get('name') ?? '').trim();
    const phone = String(formData.get('phone') ?? '').trim();
    const trip = String(formData.get('trip') ?? '').trim();

    const nextErrors: typeof errors = {};
    if (!name) nextErrors.name = t('requiredError');
    if (!phone) nextErrors.phone = t('requiredError');
    else if (phone.replace(/\D/g, '').length < 10)
      nextErrors.phone = t('phoneError');
    if (!trip) nextErrors.trip = t('requiredError');

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="rounded-3xl border border-success/40 bg-success/5 p-6">
        <h3 className="font-display text-xl font-semibold text-primary">
          {t('successTitle')}
        </h3>
        <p className="mt-2 text-text/75">{t('safarSuccess')}</p>
        <Button
          variant="ghost"
          className="mt-4 -ml-3"
          onClick={() => setSubmitted(false)}
        >
          {t('sendAnother')}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label={t('name')} htmlFor="safar-name" danger={errors.name}>
          <input
            id="safar-name"
            name="name"
            autoComplete="name"
            className={cn(fieldInputClass, fieldErrorClass(errors.name))}
            aria-invalid={Boolean(errors.name)}
          />
        </FormField>

        <FormField label={t('phone')} htmlFor="safar-phone" danger={errors.phone}>
          <input
            id="safar-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            className={cn(fieldInputClass, fieldErrorClass(errors.phone))}
            aria-invalid={Boolean(errors.phone)}
          />
        </FormField>

        <FormField label={t('trip')} htmlFor="safar-trip" danger={errors.trip}>
          <select
            id="safar-trip"
            name="trip"
            defaultValue=""
            className={cn(fieldInputClass, fieldErrorClass(errors.trip))}
            aria-invalid={Boolean(errors.trip)}
          >
            <option value="" disabled>
              —
            </option>
            {trips.map((trip) => (
              <option key={trip.id} value={trip.id}>
                {trip.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label={t('partySize')} htmlFor="safar-party">
          <input
            id="safar-party"
            name="partySize"
            type="number"
            min={0}
            defaultValue={0}
            inputMode="numeric"
            className={fieldInputClass}
          />
        </FormField>
      </div>

      <div className="sr-only" aria-hidden="true">
        <label>
          {t('websiteField')}
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <Button type="submit" variant="primary">
        {t('submit')}
      </Button>
    </form>
  );
}
