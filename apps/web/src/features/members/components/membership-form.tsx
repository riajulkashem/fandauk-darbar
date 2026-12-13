'use client';

/**
 * Why client: interactive application form (final plan §5.11).
 * Sample submit only — phase 3 posts via the members repository.
 */
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  FormField,
  fieldErrorClass,
  fieldInputClass,
} from '@/components/ui/form-field';
import type { Locale } from '@/i18n/routing';
import { cn, pickLocalized } from '@/lib/utils';
import { membershipSchema, type MembershipFormValues } from '../schema';
import type { ComplexProject } from '../types';

interface MembershipFormProps {
  projects: ComplexProject[];
  locale: Locale;
}

export function MembershipForm({ projects, locale }: MembershipFormProps) {
  const t = useTranslations('membershipPage');
  const forms = useTranslations('forms');
  const common = useTranslations('common');
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<MembershipFormValues>({
    resolver: zodResolver(membershipSchema),
    defaultValues: { type: 'lifetime', projects: [] },
  });
  const watchedType = useWatch({ control, name: 'type' });

  const errorText = (code?: string) =>
    code === 'required'
      ? forms('requiredError')
      : code === 'phone'
        ? forms('phoneError')
        : code === 'projects'
          ? forms('projectsError')
          : code === 'consent'
            ? forms('consentError')
            : undefined;

  if (submitted) {
    return (
      <div className="rounded-[20px] border border-success/40 bg-success/5 p-6">
        <p className="font-display text-xl font-semibold text-primary">
          {t('successText')}
        </p>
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
          setSubmitted(true); // bot trap
          return;
        }
        void handleSubmit(() => setSubmitted(true))(e);
      }}
      className="space-y-5"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label={t('typeLabel')} htmlFor="member-type" error={errorText(errors.type?.message)}>
          <select id="member-type" className={cn(fieldInputClass, fieldErrorClass(errorText(errors.type?.message)))} aria-invalid={Boolean(errors.type)} {...register('type')}>
            <option value="lifetime">{t('types.lifetime')}</option>
            <option value="complex">{t('types.complex')}</option>
          </select>
        </FormField>

        <FormField label={forms('name')} htmlFor="member-name" error={errorText(errors.name?.message)}>
          <input id="member-name" autoComplete="name" className={cn(fieldInputClass, fieldErrorClass(errorText(errors.name?.message)))} aria-invalid={Boolean(errors.name)} {...register('name')} />
        </FormField>

        <FormField label={forms('phone')} htmlFor="member-phone" error={errorText(errors.mobile?.message)}>
          <input id="member-phone" type="tel" autoComplete="tel" inputMode="tel" className={cn(fieldInputClass, fieldErrorClass(errorText(errors.mobile?.message)))} aria-invalid={Boolean(errors.mobile)} {...register('mobile')} />
        </FormField>

        <FormField label={t('villageLabel')} htmlFor="member-village">
          <input id="member-village" className={fieldInputClass} {...register('village')} />
        </FormField>
      </div>

      {watchedType === 'complex' ? (
        <fieldset>
          <legend className="mb-2 font-medium text-primary">
            {t('projectsLabel')}
          </legend>
          <div className="space-y-2">
            {projects.map((project) => (
              <label key={project.id} className="flex min-h-11 cursor-pointer items-center gap-3">
                <input type="checkbox" value={project.id} className="h-5 w-5 accent-[#0e4d3a]" {...register('projects')} />
                <span>
                  {pickLocalized(project.name, locale)}
                  {project.verify ? (
                    <span
                      data-verify
                      className="ml-2 inline-flex items-center rounded-full bg-marigold-soft px-2 py-0.5 align-middle text-xs font-medium text-accent-ink"
                    >
                      {common('verifyTag')}
                    </span>
                  ) : null}
                </span>
              </label>
            ))}
          </div>
          {errorText(errors.projects?.message) ? (
            <p role="alert" className="mt-2 text-sm font-medium text-danger">
              {errorText(errors.projects?.message)}
            </p>
          ) : null}
        </fieldset>
      ) : null}

      <FormField label={t('noteLabel')} htmlFor="member-note">
        <textarea id="member-note" rows={3} className={fieldInputClass} {...register('note')} />
      </FormField>

      <div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input type="checkbox" className="h-5 w-5 accent-[#0e4d3a]" {...register('consent')} />
          <span className="font-medium">{t('consentLabel')}</span>
        </label>
        {errorText(errors.consent?.message) ? (
          <p role="alert" className="mt-1 text-sm font-medium text-danger">
            {errorText(errors.consent?.message)}
          </p>
        ) : null}
      </div>

      <div className="sr-only" aria-hidden="true">
        <label>
          {forms('websiteField')}
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <Button type="submit" variant="primary" disabled={isSubmitting}>
        {t('submit')}
      </Button>
    </form>
  );
}
