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
import { SESSION_COOKIE, SESSION_KEY } from '../session';

export function LoginForm() {
  const locale = useLocale() as 'bn' | 'en';
  const L = (v: { bn: string; en: string }) => loc(v, locale);
  const [email, setEmail] = useState('abdullah.murid@example.com');
  const [password, setPassword] = useState('');
  const [errorFields, setErrorFields] = useState<string[]>([]);

  useEffect(() => {
    try {
      if (localStorage.getItem(SESSION_KEY)) {
        // Full navigation so the session cookie reaches the server guard.
        window.location.replace(withLocale(locale, '/account'));
      }
    } catch {
      // storage unavailable — stay on the form
    }
  }, [locale]);

  function doLogin(loginEmail: string) {
    try {
      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          donorId: 'demo-donor',
          email: loginEmail,
          at: new Date().toISOString(),
        }),
      );
      localStorage.setItem('fds-email', JSON.stringify(loginEmail));
    } catch {
      // cookie below still gates the account area
    }
    document.cookie = `${SESSION_COOKIE}=1; path=/; max-age=2592000; samesite=lax`;
    fdsToast(
      locale === 'bn'
        ? 'স্বাগতম! খাদেম ড্যাশবোর্ডে প্রবেশ করেছেন'
        : 'Welcome! Signed in to the Khadim dashboard',
      'ok',
    );
    // Full navigation so the just-set cookie reaches the server guard.
    window.location.href = withLocale(locale, '/account');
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
      <button className="btn-gold mt-6 w-full !py-3.5" type="submit">
        <TplIcon name="user" size={17} />{' '}
        {L({ bn: 'সাইন ইন', en: 'Sign In' })}
      </button>
      <button
        className="btn-line mt-2.5 w-full !py-3"
        type="button"
        onClick={() => doLogin('abdullah.murid@example.com')}
      >
        <TplIcon name="star" size={16} />{' '}
        {L({
          bn: 'ডেমো খাদেম অ্যাকাউন্টে প্রবেশ',
          en: 'Enter demo Khadim account',
        })}
      </button>
      <p className="muted mt-4 text-center text-[11px]">
        {L({ bn: 'সদস্য নন?', en: 'Not a member?' })}{' '}
        <Link
          href={withLocale(locale, '/membership')}
          className="gold-text font-bold"
        >
          {L({ bn: 'সদস্যপদ নিন', en: 'Join membership' })}
        </Link>
      </p>
    </form>
  );
}
