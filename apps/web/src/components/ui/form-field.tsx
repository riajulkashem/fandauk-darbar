import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Shared input styling for every form field (DRY — website-plan §6). */
export const fieldInputClass =
  'w-full min-h-11 rounded-2xl border border-sand bg-surface px-4 py-2.5 text-text placeholder:text-text/35 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20';

interface FormFieldProps {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}

/** Label + control + hint/error wrapper used by all request forms. */
export function FormField({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block font-medium text-primary">
        {label}
      </label>
      {children}
      {hint && !error ? (
        <p className="mt-1.5 text-sm text-text/50">{hint}</p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-1.5 text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function fieldErrorClass(error?: string) {
  return cn(error && 'border-danger');
}
