'use client';

/**
 * Why client: two-step OTP interaction + localStorage session (mock).
 * Final plan §5.14: mobile + one-time code; the mock code is displayed
 * ONLY in development. Real OTP delivery/verification is backend work.
 */
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  FormField,
  fieldErrorClass,
  fieldInputClass,
} from '@/components/ui/form-field';
import { cn, withLocale } from '@/lib/utils';
import { SESSION_COOKIE, SESSION_KEY } from '../session';
import { OTP_KEY } from './otp-storage';

export function LoginForm() {
  const auth = useTranslations('auth');
  const forms = useTranslations('forms');
  const locale = useLocale() as 'bn' | 'en';
  const router = useRouter();

  const [step, setStep] = useState<'mobile' | 'otp'>('mobile');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [mockCode, setMockCode] = useState<string | null>(null);

  const isDev = process.env.NODE_ENV === 'development';

  function sendCode() {
    if (mobile.replace(/\D/g, '').length < 10) {
      setError(forms('phoneError'));
      return;
    }
    const code = String(Math.floor(100_000 + Math.random() * 900_000));
    try {
      localStorage.setItem(OTP_KEY, JSON.stringify({ mobile, code }));
    } catch {
      // storage unavailable — code kept in component state below
    }
    setMockCode(code);
    setError(null);
    setStep('otp');
  }

  function verify() {
    let expected: string | null = mockCode;
    try {
      const raw = localStorage.getItem(OTP_KEY);
      if (raw) expected = (JSON.parse(raw) as { code: string }).code;
    } catch {
      // fall back to in-state code
    }
    if (!expected || otp.trim() !== expected) {
      setError(auth('wrongCode'));
      return;
    }
    try {
      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          donorId: 'demo-donor',
          mobile,
          at: new Date().toISOString(),
        }),
      );
    } catch {
      // storage unavailable — cookie below still gates the account area
    }
    document.cookie = `${SESSION_COOKIE}=1; path=/; max-age=2592000; samesite=lax`;
    router.push(withLocale(locale, '/account'));
  }

  return (
    <div className="space-y-5">
      {step === 'mobile' ? (
        <>
          <FormField
            label={forms('phone')}
            htmlFor="login-mobile"
            error={error ?? undefined}
          >
            <input
              id="login-mobile"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className={cn(fieldInputClass, fieldErrorClass(error ?? undefined))}
              aria-invalid={Boolean(error)}
            />
          </FormField>
          <Button variant="accent" size="lg" onClick={sendCode}>
            {auth('sendCode')}
          </Button>
        </>
      ) : (
        <>
          <FormField
            label={auth('otpLabel')}
            htmlFor="login-otp"
            error={error ?? undefined}
          >
            <input
              id="login-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className={cn(
                fieldInputClass,
                'tracking-[0.3em] tabular-nums',
                fieldErrorClass(error ?? undefined),
              )}
              aria-invalid={Boolean(error)}
            />
          </FormField>

          {isDev && mockCode ? (
            <p className="rounded-2xl bg-marigold-soft px-4 py-3 text-sm text-text/75">
              {auth('mockCodeLabel')}:{' '}
              <strong className="tabular-nums tracking-widest text-primary">
                {mockCode}
              </strong>
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="accent" size="lg" onClick={verify}>
              {auth('verifyCode')}
            </Button>
            <Button variant="ghost" size="sm" onClick={sendCode}>
              {auth('resend')}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
