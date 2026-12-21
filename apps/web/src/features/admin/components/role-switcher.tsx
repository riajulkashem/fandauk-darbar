'use client';

/**
 * Why client: switching the demo role writes the role cookie and asks the
 * server to re-render with that role's scoped data. Mock mode only — in
 * API mode the role comes from the verified session (/auth/me/), and
 * donors belong in /account, so neither switcher nor donor option shows.
 */
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { LogOut } from 'lucide-react';
import { ADMIN_ROLES, ADMIN_ROLE_COOKIE, ROLE_STORAGE_KEY } from '../access';
import { AppSelect } from '@/components/ui/app-select';
import { API_ENABLED } from '@/lib/api';
import { logoutSession } from '@/features/donor-area/session';
import { withLocale } from '@/lib/utils';
import type { AdminRole } from '../types';

export function RoleSwitcher({ current }: { current: AdminRole }) {
  const t = useTranslations('admin');
  const router = useRouter();

  if (API_ENABLED) return null;

  const options = ADMIN_ROLES.filter((r) => r !== 'donor_member');

  function onChange(role: AdminRole) {
    document.cookie = `${ADMIN_ROLE_COOKIE}=${role}; path=/; max-age=2592000; samesite=lax`;
    try {
      localStorage.setItem(ROLE_STORAGE_KEY, role);
    } catch {
      // cookie above still scopes the server render
    }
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
      <AppSelect
        id="demo-role"
        className="!w-auto min-w-40 font-semibold"
        size="sm"
        value={current}
        onChange={(v) => onChange(v as AdminRole)}
        ariaLabel={t('roleLabel')}
        isSearchable={false}
        options={options.map((role) => ({ value: role, label: t(`roles.${role}`) }))}
      />
    </div>
  );
}

/** Sign out everywhere: server token (API mode) + all client stores, then /login. */
export function DemoLogoutButton({ label }: { label: string }) {
  const locale = useLocale() as 'bn' | 'en';
  return (
    <button
      type="button"
      className="grid h-9 w-9 flex-none place-items-center rounded-lg border border-white/20 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
      aria-label={label}
      title={label}
      onClick={async () => {
        await logoutSession();
        window.location.href = withLocale(locale, '/login');
      }}
    >
      <LogOut size={16} />
    </button>
  );
}
