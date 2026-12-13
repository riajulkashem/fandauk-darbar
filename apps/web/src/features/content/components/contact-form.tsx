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

/**
 * Contact message form — sample submit in the UI phase (no network);
 * phase 3 wires it to the API. Honeypot field silently traps bots.
 */
export function ContactForm() {
  const t = useTranslations('forms');
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    phone?: string;
    message?: string;
  }>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (String(formData.get('website') ?? '').trim()) {
      setSubmitted(true); // bot trap: pretend success, store nothing
      return;
    }
    const name = String(formData.get('name') ?? '').trim();
    const phone = String(formData.get('phone') ?? '').trim();
    const message = String(formData.get('message') ?? '').trim();

    const nextErrors: typeof errors = {};
    if (!name) nextErrors.name = t('requiredError');
    if (!phone) nextErrors.phone = t('requiredError');
    else if (phone.replace(/\D/g, '').length < 10)
      nextErrors.phone = t('phoneError');
    if (!message) nextErrors.message = t('requiredError');

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="rounded-3xl border border-success/40 bg-success/5 p-6">
        <h3 className="font-display text-xl font-semibold text-primary">
          {t('successTitle')}
        </h3>
        <p className="mt-2 text-text/75">{t('contactSuccess')}</p>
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
      <FormField label={t('name')} htmlFor="contact-name" danger={errors.name}>
        <input
          id="contact-name"
          name="name"
          autoComplete="name"
          className={cn(fieldInputClass, fieldErrorClass(errors.name))}
          aria-invalid={Boolean(errors.name)}
        />
      </FormField>

      <FormField label={t('phone')} htmlFor="contact-phone" danger={errors.phone}>
        <input
          id="contact-phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          className={cn(fieldInputClass, fieldErrorClass(errors.phone))}
          aria-invalid={Boolean(errors.phone)}
        />
      </FormField>

      <FormField
        label={t('message')}
        htmlFor="contact-message"
        danger={errors.message}
      >
        <textarea
          id="contact-message"
          name="message"
          rows={5}
          className={cn(fieldInputClass, fieldErrorClass(errors.message))}
          aria-invalid={Boolean(errors.message)}
        />
      </FormField>

      {/* Honeypot — hidden from people, obvious to bots. */}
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
