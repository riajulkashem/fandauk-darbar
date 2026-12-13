import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Shared input styling for every form field (DRY — website-plan §6). */
export const fieldInputClass =
  'w-full min-h-11 rounded-2xl border border-sand bg-white px-4 py-2.5 text-text placeholder:text-text/35 focus:border-primary focus:outline-none';

interface FormFieldProps {
  label: string;
  htmlFor: string;
  hint?: string;
  danger?: string;
  children: ReactNode;
  className?: string;
}

/** Label + control + hint/danger wrapper used by all request forms. */
export function FormField({
  label,
  htmlFor,
  hint,
  danger,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block font-medium text-primary">
        {label}
      </label>
      {children}
      {hint && !danger ? (
        <p className="mt-1.5 text-sm text-text/50">{hint}</p>
      ) : null}
      {danger ? (
        <p role="alert" className="mt-1.5 text-sm font-medium text-danger">
          {danger}
        </p>
      ) : null}
    </div>
  );
}

export function fieldErrorClass(danger?: string) {
  return cn(danger && 'border-danger');
}
