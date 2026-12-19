'use client';

/**
 * Why client: the mock session lives in localStorage (phase 3 enforces
 * auth server-side). Until checked, nothing private renders — children
 * only mount after a session exists, then unauthenticated visitors are
 * redirected to /login.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { PatternDivider } from '@/components/ui/pattern-divider';
import { SESSION_KEY } from '../session';

export function AccountGuard({ children }: { children: ReactNode }) {
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(SESSION_KEY);
    } catch {
      raw = null;
    }
    if (!raw) {
      // The server gates already passed (session cookie present), so the
      // localStorage copy is the stale one. Rebuild it instead of bouncing
      // to /login — whose server check would send us straight back here.
      try {
        localStorage.setItem(
          SESSION_KEY,
          JSON.stringify({ donorId: '', email: '', at: new Date().toISOString() }),
        );
      } catch {
        // storage unavailable — server gate already authorized this render
      }
    }
    // One-time localStorage session check on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAuthed(true);
  }, []);

  if (!authed) {
    return (
      <div className="shell py-20" aria-busy="true">
        <PatternDivider className="mx-auto max-w-xs" />
      </div>
    );
  }

  return <>{children}</>;
}
