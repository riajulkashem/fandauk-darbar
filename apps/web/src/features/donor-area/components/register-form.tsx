'use client';

/**
 * Donor self-registration + email OTP sign-in form.
 * API mode: POST /auth/register/ (auto-login on success) and
 * /auth/otp/request|verify/. Mock mode keeps the demo-session flow so
 * offline demos still reach the account area.
 */
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { loc } from '@/lib/template';
import { fdsToast } from '@/components/template/toast';
import { withLocale } from '@/lib/utils';
import { API_BASE_URL, API_ENABLED } from '@/lib/api';
import {
  ADMIN_ROLE_COOKIE,
  ROLE_STORAGE_KEY,
} from '@/features/admin/access';
import { SESSION_COOKIE, SESSION_KEY } from '../session';

interface TokenResponse {
  token: string;
  user: { role: string; person_id: number | null };
}

function applySession(data: TokenResponse, email: string, locale: 'bn' | 'en') {
  const role = data.user.role;
  try {
    localStorage.setItem('darbar-api-token', data.token);
    localStorage.setItem(ROLE_STORAGE_KEY, role);
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        donorId: String(data.user.person_id ?? 'staff'),
        email,
        at: new Date().toISOString(),
      }),
    );
    localStorage.setItem('fds-email', JSON.stringify(email));
  } catch {
    // cookies below still gate the areas
  }
  document.cookie = `${ADMIN_ROLE_COOKIE}=${role}; path=/; max-age=2592000; samesite=lax`;
  document.cookie = `${SESSION_COOKIE}=1; path=/; max-age=2592000; samesite=lax`;
  window.location.href = withLocale(locale, '/account');
}

export function RegisterForm() {
  const locale = useLocale() as 'bn' | 'en';
  const L = (v: { bn: string; en: string }) => loc(v, locale);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [village, setVillage] = useState('');
  const [busy, setBusy] = useState(false);
  const [otpEmail, setOtpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);

  async function onRegister(e: FormEvent) {
    e.preventDefault();
    if (!API_ENABLED) {
      try {
        localStorage.setItem(
          SESSION_KEY,
          JSON.stringify({ donorId: 'demo-donor', email, at: new Date().toISOString() }),
        );
        localStorage.setItem(ROLE_STORAGE_KEY, 'donor_member');
        localStorage.setItem('fds-email', JSON.stringify(email));
      } catch {
        // cookie below still gates
      }
      document.cookie = `${SESSION_COOKIE}=1; path=/; max-age=2592000; samesite=lax`;
      document.cookie = `${ADMIN_ROLE_COOKIE}=donor_member; path=/; max-age=2592000; samesite=lax`;
      window.location.href = withLocale(locale, '/account');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/register/`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ name, email, mobile, password, village }),
      });
      if (!res.ok) throw new Error('register failed');
      const data = (await res.json()) as TokenResponse;
      applySession(data, email.trim(), locale);
    } catch {
      fdsToast(L({ bn: 'নিবন্ধন ব্যর্থ — তথ্য যাচাই করুন।', en: 'Registration failed — check your details.' }), 'err');
      setBusy(false);
    }
  }

  async function sendOtp() {
    setOtpBusy(true);
    try {
      await fetch(`${API_BASE_URL}/api/v1/auth/otp/request/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email: otpEmail.trim() }),
      });
      fdsToast(
        L({ bn: 'কোড পাঠানো হয়েছে (যদি অ্যাকাউন্ট থাকে)', en: 'Code sent (if an account exists)' }),
        'ok',
      );
    } catch {
      fdsToast(L({ bn: 'কোড পাঠানো যায়নি।', en: 'Could not send code.' }), 'err');
    } finally {
      setOtpBusy(false);
    }
  }

  async function verifyOtp(e: FormEvent) {
    e.preventDefault();
    setOtpBusy(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/otp/verify/`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email: otpEmail.trim(), code: otpCode.trim() }),
      });
      if (!res.ok) throw new Error('otp failed');
      const data = (await res.json()) as TokenResponse;
      applySession(data, otpEmail.trim(), locale);
    } catch {
      fdsToast(L({ bn: 'ভুল বা মেয়াদোত্তীর্ণ কোড।', en: 'Invalid or expired code.' }), 'err');
      setOtpBusy(false);
    }
  }

  const inp = 'inp';

  return (
    <div className="space-y-8">
      <form onSubmit={onRegister} noValidate data-form="register">
        <h2 className="mb-1 text-xl font-bold">
          {L({ bn: 'দাতা অ্যাকাউন্ট তৈরি করুন', en: 'Create donor account' })}
        </h2>
        <p className="mb-5 text-[13px] text-text/60">
          {L({
            bn: 'নিবন্ধন করে নিজের দানের ইতিহাস ও রসিদ দেখুন।',
            en: 'Register to see your donation history and receipts.',
          })}
        </p>
        <div className="space-y-4">
          <div>
            <label className="lbl" htmlFor="reg-name">
              {L({ bn: 'নাম *', en: 'Name *' })}
            </label>
            <input id="reg-name" className={inp} required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="lbl" htmlFor="reg-email">
              {L({ bn: 'ইমেইল *', en: 'Email *' })}
            </label>
            <input id="reg-email" className={inp} type="email" required autoComplete="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="lbl" htmlFor="reg-mobile">
              {L({ bn: 'মোবাইল *', en: 'Mobile *' })}
            </label>
            <input id="reg-mobile" className={inp} type="tel" required autoComplete="tel" dir="ltr" value={mobile} onChange={(e) => setMobile(e.target.value)} />
          </div>
          <div>
            <label className="lbl" htmlFor="reg-password">
              {L({ bn: 'পাসওয়ার্ড *', en: 'Password *' })}
            </label>
            <input id="reg-password" className={inp} type="password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div>
            <label className="lbl" htmlFor="reg-village">
              {L({ bn: 'গ্রাম', en: 'Village' })}
            </label>
            <input id="reg-village" className={inp} autoComplete="address-level2" value={village} onChange={(e) => setVillage(e.target.value)} />
          </div>
        </div>
        <button className="btn-gold mt-6 w-full !py-3" type="submit" disabled={busy}>
          {L({ bn: 'অ্যাকাউন্ট তৈরি করুন', en: 'Create account' })}
        </button>
        <p className="mt-4 text-center text-[12px] text-text/60">
          {L({ bn: 'অ্যাকাউন্ট আছে?', en: 'Already have an account?' })}{' '}
          <Link href={withLocale(locale, '/login')} className="gold-text font-bold">
            {L({ bn: 'সাইন ইন করুন', en: 'Sign in' })}
          </Link>
        </p>
      </form>

      {API_ENABLED ? (
        <form onSubmit={verifyOtp} noValidate data-form="otp" className="border-t border-[var(--glass-border)] pt-6">
          <h3 className="mb-3 text-[15px] font-bold">
            {L({ bn: 'ইমেইল কোড দিয়ে লগইন', en: 'Sign in with email code' })}
          </h3>
          <div className="space-y-3">
            <div>
              <label className="lbl" htmlFor="otp-email">
                {L({ bn: 'ইমেইল *', en: 'Email *' })}
              </label>
              <input id="otp-email" className={inp} type="email" dir="ltr" autoComplete="email" value={otpEmail} onChange={(e) => setOtpEmail(e.target.value)} />
            </div>
            <div>
              <label className="lbl" htmlFor="otp-code">
                {L({ bn: '৬ ডিজিটের কোড', en: '6-digit code' })}
              </label>
              <input id="otp-code" className={inp} dir="ltr" inputMode="numeric" maxLength={6} value={otpCode} onChange={(e) => setOtpCode(e.target.value)} />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" className="btn-soft flex-1 !py-2.5" disabled={otpBusy || !otpEmail.trim()} onClick={sendOtp}>
              {L({ bn: 'কোড পাঠান', en: 'Send code' })}
            </button>
            <button type="submit" className="btn-gold flex-1 !py-2.5" disabled={otpBusy || otpCode.trim().length !== 6}>
              {L({ bn: 'কোড দিয়ে সাইন ইন', en: 'Sign in with code' })}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
