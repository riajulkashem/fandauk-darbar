'use client';

/**
 * Why client: demo approve/verify/reject actions with immediate feedback.
 * State is local to this demo panel (refresh resets it); phase 3 calls
 * the API, re-checking the actor's role and writing an audit entry.
 */
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { fdsToast } from '@/components/template/toast';
import { API_ENABLED, apiJson } from '@/lib/api';
import { cn } from '@/lib/utils';

type Outcome = 'primary' | 'rejected' | null;

export function ReviewActions({
  kind,
  primaryLabelKey,
  endpoint,
  rejectEndpoint,
}: {
  /** Which done-message variant to show ('verified' | 'approved' | 'confirmed'). */
  kind: 'verified' | 'approved' | 'confirmed';
  primaryLabelKey: 'verifyPost' | 'approve' | 'confirm';
  /** API mode: POST target for the primary action (ignored in mock mode). */
  endpoint?: string;
  /** API mode: POST target for reject (defaults to `endpoint`). */
  rejectEndpoint?: string;
}) {
  const t = useTranslations('admin');
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [busy, setBusy] = useState(false);

  async function act(target: string | undefined, result: Exclude<Outcome, null>) {
    if (busy) return;
    if (API_ENABLED && target) {
      setBusy(true);
      try {
        await apiJson(target, { method: 'POST', body: '{}' });
      } catch {
        setBusy(false);
        fdsToast('API error — please try again', 'err');
        return;
      }
      setBusy(false);
    }
    setOutcome(result);
    fdsToast(
      result === 'rejected' ? t('done.rejected') : t(`done.${kind}` as 'done.verified'),
      result === 'rejected' ? 'warn' : 'ok',
    );
  }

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
        disabled={busy}
        onClick={() => void act(endpoint, 'primary')}
      >
        {t(`actions.${primaryLabelKey}`)}
      </button>
      <button
        type="button"
        className="btn-line !px-3 !py-1.5 !text-[12px]"
        disabled={busy}
        onClick={() => void act(rejectEndpoint ?? endpoint, 'rejected')}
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
