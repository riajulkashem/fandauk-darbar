'use client';

/**
 * Forgot-password request + reset-confirm forms.
 * API mode: POST /auth/password-reset/request|confirm/.
 * Mock mode: demo note only (no credential store client-side).
 */
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Corners } from '@/components/template/primitives';
import { fdsToast } from '@/components/template/toast';
import { API_ENABLED, apiJson } from '@/lib/api';
import { withLocale } from '@/lib/utils';

export function ForgotPasswordForm() {
  const t = useTranslations('accountProfile');
  const adminT = useTranslations('admin');
  const locale = useLocale() as 'bn' | 'en';
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!API_ENABLED) {
      fdsToast(adminT('actions.demoSubmitNote'), 'info');
      return;
    }
    setBusy(true);
    try {
      await apiJson('/api/v1/auth/password-reset/request/', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), locale }),
      });
      setSent(true);
    } catch {
      // Enumeration-safe: never reveal whether the email exists.
      setSent(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="glass relative rounded-3xl p-8"
      aria-busy={busy}
    >
      <Corners />
      <h1 className="text-xl font-bold">{t('forgotTitle')}</h1>
      <p className="muted mt-2 text-[13px] leading-relaxed">{t('forgotText')}</p>
      {sent ? (
        <p role="status" className="mt-5 text-sm font-semibold text-primary">
          {t('resetSent')}
        </p>
      ) : (
        <>
          <div className="mt-5">
            <label className="lbl" htmlFor="forgot-email">
              {t('email')}
            </label>
            <input
              id="forgot-email"
              className="inp"
              type="email"
              dir="ltr"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="btn-gold mt-5 w-full !py-3"
            disabled={busy}
          >
            {t('sendReset')}
          </button>
        </>
      )}
      <p className="muted mt-4 text-center text-[11px]">
        <Link href={withLocale(locale, '/login')} className="gold-text font-bold">
          {t('backToLogin')}
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({
  uid,
  token,
}: {
  uid: string | null;
  token: string | null;
}) {
  const t = useTranslations('accountProfile');
  const adminT = useTranslations('admin');
  const locale = useLocale() as 'bn' | 'en';
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const missingLink = !uid || !token;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (missingLink) {
      setError(t('invalidLink'));
      return;
    }
    if (newPw !== confirmPw) {
      setError(t('passwordMismatch'));
      return;
    }
    if (newPw.length < 8) {
      setError(t('passwordShort'));
      return;
    }
    if (!API_ENABLED) {
      fdsToast(adminT('actions.demoSubmitNote'), 'info');
      return;
    }
    setBusy(true);
    try {
      await apiJson('/api/v1/auth/password-reset/confirm/', {
        method: 'POST',
        body: JSON.stringify({ uid, token, new_password: newPw }),
      });
      setDone(true);
    } catch {
      setError(t('invalidLink'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="glass relative rounded-3xl p-8"
      aria-busy={busy}
    >
      <Corners />
      <h1 className="text-xl font-bold">{t('resetTitle')}</h1>
      <p className="muted mt-2 text-[13px] leading-relaxed">{t('resetText')}</p>
      {done ? (
        <p role="status" className="mt-5 text-sm font-semibold text-primary">
          {t('resetDone')}
        </p>
      ) : (
        <>
          <div className="mt-5 space-y-4">
            <div>
              <label className="lbl" htmlFor="reset-new">
                {t('newPassword')}
              </label>
              <input
                id="reset-new"
                className="inp"
                type="password"
                autoComplete="new-password"
                required
                disabled={missingLink}
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
              />
            </div>
            <div>
              <label className="lbl" htmlFor="reset-confirm">
                {t('confirmPassword')}
              </label>
              <input
                id="reset-confirm"
                className="inp"
                type="password"
                autoComplete="new-password"
                required
                disabled={missingLink}
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
              />
            </div>
          </div>
          {error || missingLink ? (
            <p role="alert" className="mt-4 text-sm text-danger">
              {error ?? t('invalidLink')}
            </p>
          ) : null}
          <button
            type="submit"
            className="btn-gold mt-5 w-full !py-3"
            disabled={busy || missingLink}
          >
            {t('setNewPassword')}
          </button>
        </>
      )}
      <p className="muted mt-4 text-center text-[11px]">
        <Link href={withLocale(locale, '/login')} className="gold-text font-bold">
          {t('backToLogin')}
        </Link>
      </p>
    </form>
  );
}
