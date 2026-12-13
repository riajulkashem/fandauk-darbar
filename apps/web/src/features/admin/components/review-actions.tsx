'use client';

/**
 * Why client: demo approve/verify/reject actions with immediate feedback.
 * State is local to this demo panel (refresh resets it); phase 3 calls
 * the API, re-checking the actor's role and writing an audit entry.
 */
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { fdsToast } from '@/components/template/toast';
import { cn } from '@/lib/utils';

type Outcome = 'primary' | 'rejected' | null;

export function ReviewActions({
  kind,
  primaryLabelKey,
}: {
  /** Which done-message variant to show ('verified' | 'approved' | 'confirmed'). */
  kind: 'verified' | 'approved' | 'confirmed';
  primaryLabelKey: 'verifyPost' | 'approve' | 'confirm';
}) {
  const t = useTranslations('admin');
  const [outcome, setOutcome] = useState<Outcome>(null);

  if (outcome) {
    return (
      <span className={outcome === 'rejected' ? 'chip cat-rose' : 'chip cat-emer'}>
        {t(
          outcome === 'rejected'
            ? 'done.rejected'
            : (`done.${kind}` as 'done.verified'),
        )}
      </span>
    );
  }

  return (
    <span className="inline-flex flex-wrap gap-1.5">
      <button
        type="button"
        className={cn('btn-gold !px-3 !py-1.5 !text-[12px]')}
        onClick={() => {
          setOutcome('primary');
          fdsToast(t(`done.${kind}` as 'done.verified'), 'ok');
        }}
      >
        {t(`actions.${primaryLabelKey}`)}
      </button>
      <button
        type="button"
        className="btn-line !px-3 !py-1.5 !text-[12px]"
        onClick={() => {
          setOutcome('rejected');
          fdsToast(t('done.rejected'), 'warn');
        }}
      >
        {t('actions.reject')}
      </button>
    </span>
  );
}

/** Demo-only toast button (export / new entry placeholders). */
export function DemoToastButton({
  label,
  message,
  variant = 'soft',
}: {
  label: string;
  message: string;
  variant?: 'soft' | 'gold' | 'line';
}) {
  const cls =
    variant === 'gold' ? 'btn-gold' : variant === 'line' ? 'btn-line' : 'btn-soft';
  return (
    <button
      type="button"
      className={cn(cls, '!px-4 !py-2 !text-[13px]')}
      onClick={() => fdsToast(message, 'info')}
    >
      {label}
    </button>
  );
}
