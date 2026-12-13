'use client';

/**
 * Why client: interactive form. Sample submit in the UI phase (no network);
 * phase 3 wires it to the API through the content repository.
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
import { contactSchema, type ContactFormValues } from '../schema';

export function ContactForm() {
  const t = useTranslations('forms');
  const [submitted, setSubmitted] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>({ resolver: zodResolver(contactSchema) });

  const errorText = (code?: string) =>
    code === 'required'
      ? t('requiredError')
      : code === 'phone'
        ? t('phoneError')
        : undefined;

  if (submitted) {
    return (
      <div className="rounded-[20px] border border-success/40 bg-success/5 p-6">
        <h3 className="font-display text-xl font-semibold text-primary">
          {t('successTitle')}
        </h3>
        <p className="mt-2 text-text/75">{t('contactSuccess')}</p>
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
          setSubmitted(true); // bot trap: pretend success, store nothing
          return;
        }
        void handleSubmit(() => setSubmitted(true))(e);
      }}
      className="space-y-5"
    >
      <FormField label={t('name')} htmlFor="contact-name" error={errorText(errors.name?.message)}>
        <input id="contact-name" autoComplete="name" className={cn(fieldInputClass, fieldErrorClass(errorText(errors.name?.message)))} aria-invalid={Boolean(errors.name)} {...register('name')} />
      </FormField>

      <FormField label={t('phone')} htmlFor="contact-phone" error={errorText(errors.phone?.message)}>
        <input id="contact-phone" type="tel" autoComplete="tel" inputMode="tel" className={cn(fieldInputClass, fieldErrorClass(errorText(errors.phone?.message)))} aria-invalid={Boolean(errors.phone)} {...register('phone')} />
      </FormField>

      <FormField label={t('message')} htmlFor="contact-message" error={errorText(errors.message?.message)}>
        <textarea id="contact-message" rows={5} className={cn(fieldInputClass, fieldErrorClass(errorText(errors.message?.message)))} aria-invalid={Boolean(errors.message)} {...register('message')} />
      </FormField>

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
