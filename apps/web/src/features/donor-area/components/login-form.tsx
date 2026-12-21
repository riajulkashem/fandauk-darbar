'use client';

/**
 * Sign-in form — exact port of the template's loginView form side:
 * email + password (demo: any 4+ char password), demo-account button.
 * Session mechanics unchanged (localStorage + cookie gate the account
 * area, phase 3 replaces with real auth).
 */
import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { loc } from '@/lib/template';
import { TplIcon } from '@/components/template/tpl-icon';
import { fdsToast } from '@/components/template/toast';
import { cn, withLocale } from '@/lib/utils';
import { API_BASE_URL, API_ENABLED, API_TOKEN_COOKIE, API_TOKEN_KEY } from '@/lib/api';
import {
  ADMIN_ROLE_COOKIE,
  ROLE_STORAGE_KEY,
  dashboardPathForRole,
  dashboardPathForStoredRole,
  roleForDemoEmail,
} from '@/features/admin/access';
import { SESSION_COOKIE, SESSION_KEY, clearSessionStorage } from '../session';

export function LoginForm() {
  const locale = useLocale() as 'bn' | 'en';
  const L = (v: { bn: string; en: string }) => loc(v, locale);
  const [email, setEmail] = useState('abdullah.murid@example.com');
  const [password, setPassword] = useState('');
  const [errorFields, setErrorFields] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      if (API_ENABLED) {
        // This form only renders when the SERVER could not verify a
        // session (a valid httpOnly token cookie redirects from the
        // login page itself). Any localStorage session left here is
        // therefore stale/unverified — clear it and stay on the form.
        // Redirecting from localStorage alone bounced /admin <-> /login
        // forever when the token was expired/deleted or the API was
        // unreachable (the server layout bounces unverified users back).
        clearSessionStorage();
        return;
      }
      if (localStorage.getItem(SESSION_KEY)) {
        // Already signed in: go to THIS role's dashboard (staff -> admin,
        // donor -> account), not always /account. Re-mirror the cookies
        // first — localStorage may outlive an expired cookie, and
        // bouncing off the server guard would loop back here.
        const role = localStorage.getItem(ROLE_STORAGE_KEY);
        const dest = dashboardPathForStoredRole(role);
        document.cookie = `${SESSION_COOKIE}=1; path=/; max-age=2592000; samesite=lax`;
        if (role) {
          document.cookie = `${ADMIN_ROLE_COOKIE}=${role}; path=/; max-age=2592000; samesite=lax`;
        }
        // Full navigation so the session cookie reaches the server guard.
        window.location.replace(withLocale(locale, dest));
      }
    } catch {
      // storage unavailable — stay on the form
    }
  }, [locale]);

  /** API mode: real token login; staff roles land in /admin, donors in /account. */
  async function apiLogin(loginEmail: string, password: string): Promise<boolean> {
    if (busy) return false;
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/token/`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email: loginEmail, password }),
      });
      if (!res.ok) throw new Error('login failed');
      const data = (await res.json()) as {
        token: string;
        user: { role: string; person_id: number | null };
      };
      const role = data.user.role;
      try {
        localStorage.setItem(API_TOKEN_KEY, data.token);
        localStorage.setItem(ROLE_STORAGE_KEY, role);
        localStorage.setItem(
          SESSION_KEY,
          JSON.stringify({
            donorId: String(data.user.person_id ?? 'staff'),
            email: loginEmail,
            at: new Date().toISOString(),
          }),
        );
        localStorage.setItem('fds-email', JSON.stringify(loginEmail));
      } catch {
        // cookies below still gate the areas
      }
      // The API also sets an httpOnly darbar-api-token cookie (SSR);
      // JS only mirrors the non-sensitive role/session cookies.
      void API_TOKEN_COOKIE;
      document.cookie = `${ADMIN_ROLE_COOKIE}=${role}; path=/; max-age=2592000; samesite=lax`;
      document.cookie = `${SESSION_COOKIE}=1; path=/; max-age=2592000; samesite=lax`;
      const dest = dashboardPathForStoredRole(role);
      window.location.href = withLocale(locale, dest);
      return true;
    } catch {
      fdsToast(
        locale === 'bn'
          ? 'লগইন ব্যর্থ — ইমেইল ও পাসওয়ার্ড যাচাই করুন'
          : 'Login failed — check your email and password',
        'err',
      );
      return false;
    } finally {
      setBusy(false);
    }
  }

  function doLogin(loginEmail: string) {
    // Mock/demo mode is role-aware too: known staff demo emails land on
    // the admin dashboard, everyone else on the donor account area.
    const role = roleForDemoEmail(loginEmail);
    try {
      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          donorId:
            role === 'donor_member' ? 'demo-donor' : `staff-${role}`,
          email: loginEmail,
          at: new Date().toISOString(),
        }),
      );
      localStorage.setItem(ROLE_STORAGE_KEY, role);
      localStorage.setItem('fds-email', JSON.stringify(loginEmail));
    } catch {
      // cookie below still gates the account area
    }
    document.cookie = `${SESSION_COOKIE}=1; path=/; max-age=2592000; samesite=lax`;
    document.cookie = `${ADMIN_ROLE_COOKIE}=${role}; path=/; max-age=2592000; samesite=lax`;
    fdsToast(locale === 'bn' ? 'স্বাগতম!' : 'Welcome!', 'ok');
    // Full navigation so the just-set cookie reaches the server guard.
    window.location.href = withLocale(locale, dashboardPathForRole(role));
  }

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const missing = [
      ...(!email.trim() ? ['lemail'] : []),
      ...(!password.trim() ? ['lpass'] : []),
    ];
    if (missing.length) {
      setErrorFields(missing);
      fdsToast(
        locale === 'bn'
          ? 'প্রয়োজনীয় ঘর পূরণ করুন'
          : 'Please fill the required fields',
        'warn',
      );
      return;
    }
    if (password.length < 4) {
      setErrorFields(['lpass']);
      fdsToast(
        locale === 'bn'
          ? 'পাসওয়ার্ড কমপক্ষে ৪ অক্ষর'
          : 'Password must be 4+ characters',
        'warn',
      );
      return;
    }
    setErrorFields([]);
    if (API_ENABLED) {
      void apiLogin(email.trim(), password);
      return;
    }
    doLogin(email.trim());
  };

  const err = (name: string) =>
    cn('inp', errorFields.includes(name) && 'err');

  return (
    <form data-form="login" onSubmit={submit} noValidate>
      <h2 className="mb-1 text-xl font-bold md:hidden">
        {L({ bn: 'খাদেম অ্যাকাউন্ট', en: 'Khadim Account' })}
      </h2>
      <div className="hidden text-[17px] font-bold md:block">
        {L({ bn: 'সাইন ইন করুন', en: 'Sign In' })}
      </div>
      <div className="mt-5 space-y-4">
        <div>
          <label className="lbl" htmlFor="login-email">
            {L({ bn: 'ইমেইল *', en: 'Email *' })}
          </label>
          <input
            id="login-email"
            className={err('lemail')}
            type="email"
            name="lemail"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label className="lbl" htmlFor="login-password">
            {L({ bn: 'পাসওয়ার্ড *', en: 'Password *' })}
          </label>
          <input
            id="login-password"
            className={err('lpass')}
            type="password"
            name="lpass"
            required
            minLength={4}
            placeholder="••••••••"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
      </div>
      <button className="btn-gold mt-6 w-full !py-3.5" type="submit" disabled={busy}>
        <TplIcon name="user" size={17} />{' '}
        {L({ bn: 'সাইন ইন', en: 'Sign In' })}
      </button>
      {!API_ENABLED ? (
        <button
          className="btn-line mt-2.5 w-full !py-3"
          type="button"
          disabled={busy}
          onClick={() => doLogin('abdullah.murid@example.com')}
        >
          <TplIcon name="star" size={16} />{' '}
          {L({
            bn: 'ডেমো খাদেম অ্যাকাউন্টে প্রবেশ',
            en: 'Enter demo Khadim account',
          })}
        </button>
      ) : null}
      <p className="mt-3 text-right text-[11px]">
        <Link
          href={withLocale(locale, '/forgot-password')}
          className="gold-text font-bold"
        >
          {L({ bn: 'পাসওয়ার্ড ভুলে গেছেন?', en: 'Forgot password?' })}
        </Link>
      </p>
      <p className="muted mt-4 text-center text-[11px]">
        {L({ bn: 'সদস্য নন?', en: 'Not a member?' })}{' '}
        <Link
          href={withLocale(locale, '/membership')}
          className="gold-text font-bold"
        >
          {L({ bn: 'সদস্যপদ নিন', en: 'Join membership' })}
        </Link>
        {' · '}
        <Link
          href={withLocale(locale, '/register')}
          className="gold-text font-bold"
        >
          {L({ bn: 'দাতা অ্যাকাউন্ট তৈরি করুন', en: 'Create donor account' })}
        </Link>
      </p>
    </form>
  );
}
