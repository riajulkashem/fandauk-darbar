'use client';

/**
 * Why client: the mock session lives in localStorage (phase 3 enforces
 * auth server-side). Until checked, nothing private renders — children
 * only mount after a session exists, then unauthenticated visitors are
 * redirected to /login.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { PatternDivider } from '@/components/ui/pattern-divider';
import { withLocale } from '@/lib/utils';
import { SESSION_KEY } from '../session';

export function AccountGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const locale = useLocale() as 'bn' | 'en';
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(SESSION_KEY);
    } catch {
      raw = null;
    }
    if (raw) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- external session sync on mount
      setAuthed(true);
    } else {
      router.replace(withLocale(locale, '/login'));
    }
  }, [locale, router]);

  if (!authed) {
    return (
      <div className="shell py-20" aria-busy="true">
        <PatternDivider className="mx-auto max-w-xs" />
      </div>
    );
  }

  return <>{children}</>;
}
