'use client';

/**
 * Why client: switching the demo role writes the role cookie and asks the
 * server to re-render with that role's scoped data.
 */
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { LogOut } from 'lucide-react';
import { ADMIN_ROLES, ADMIN_ROLE_COOKIE } from '../access';
import { API_ENABLED, API_TOKEN_KEY, apiFetch } from '@/lib/api';
import type { AdminRole } from '../types';

export function RoleSwitcher({ current }: { current: AdminRole }) {
  const t = useTranslations('admin');
  const router = useRouter();

  function onChange(role: AdminRole) {
    document.cookie = `${ADMIN_ROLE_COOKIE}=${role}; path=/; max-age=2592000; samesite=lax`;
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2">
      <label
        htmlFor="demo-role"
        className="hidden text-[12px] font-bold whitespace-nowrap xl:block"
        style={{ color: 'var(--adm-mute)' }}
      >
        {t('roleLabel')}
      </label>
      <select
        id="demo-role"
        className="inp !w-auto !py-2 text-[13px] font-semibold"
        value={current}
        onChange={(e) => onChange(e.target.value as AdminRole)}
        aria-label={t('roleLabel')}
      >
        {ADMIN_ROLES.map((role) => (
          <option key={role} value={role}>
            {t(`roles.${role}`)}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Demo sign-out: clears the role cookie (back to the super-admin default). */
export function DemoLogoutButton({ label }: { label: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className="grid h-9 w-9 flex-none place-items-center rounded-lg border border-white/20 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
      aria-label={label}
      title={label}
      onClick={async () => {
        if (API_ENABLED) {
          try {
            await apiFetch('/api/v1/auth/logout/', {
              method: 'POST',
              body: '{}',
              headers: { 'Content-Type': 'application/json' },
            });
          } catch {
            // server cookie/token cleanup is best-effort here
          }
          try {
            localStorage.removeItem(API_TOKEN_KEY);
          } catch {
            // storage unavailable — navigation still proceeds
          }
        }
        document.cookie = `${ADMIN_ROLE_COOKIE}=; path=/; max-age=0`;
        router.refresh();
      }}
    >
      <LogOut size={16} />
    </button>
  );
}
