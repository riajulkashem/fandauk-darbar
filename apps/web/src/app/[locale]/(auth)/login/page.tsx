import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/features/donor-area/components/login-form';
import {
  ADMIN_ROLE_COOKIE,
  dashboardPathForRole,
  dashboardPathForStoredRole,
} from '@/features/admin/access';
import { getCurrentAdminUser } from '@/features/admin/session';
import { API_ENABLED, API_TOKEN_COOKIE } from '@/lib/api';
import { SESSION_COOKIE } from '@/features/donor-area/session';
import { withLocale } from '@/lib/utils';
import { ShamsaSvg } from '@/components/template/art';
import { Corners } from '@/components/template/primitives';
import { dispCls, loc } from '@/lib/template';
import type { Locale } from '@/i18n/routing';

/** Login is private entry — never indexed. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** Sign-in (template loginView): emerald welcome panel + form. */
export default async function LoginPage({
  params,
}: PageProps<'/[locale]/login'>) {
  const locale = (await params).locale as Locale;
  // Already signed in: go straight to THIS role's dashboard
  // (staff -> /admin, donor -> /account) instead of showing the form.
  // API mode: only a REAL API token counts, verified via /auth/me/ —
  // a leftover mock-session/role cookie from before the mode switch
  // renders the form (which clears it and does a real API login).
  const cookieStore = await cookies();
  if (API_ENABLED) {
    if (cookieStore.has(API_TOKEN_COOKIE)) {
      const me = await getCurrentAdminUser();
      if (me.email) {
        redirect(withLocale(locale, dashboardPathForRole(me.role)));
      }
    }
  } else if (cookieStore.has(SESSION_COOKIE)) {
    redirect(
      withLocale(
        locale,
        dashboardPathForStoredRole(cookieStore.get(ADMIN_ROLE_COOKIE)?.value),
      ),
    );
  }
  const L = (v: { bn: string; en: string }) => loc(v, locale);

  return (
    <div className="mx-auto max-w-4xl px-4 pt-12 pb-20 sm:px-6">
      <div className="glass relative grid overflow-hidden rounded-3xl md:grid-cols-2">
        <Corners />
        <div
          className="relative hidden flex-col justify-between overflow-hidden p-8 sm:p-10 md:flex"
          style={{
            background:
              'linear-gradient(160deg,var(--emerald-deep),var(--secondary))',
          }}
        >
          <div className="pointer-events-none absolute -right-12 -bottom-12 opacity-25">
            <ShamsaSvg size={260} />
          </div>
          <div>
            <div className="gold-text font-ar text-xl" dir="rtl">
              إِنَّمَا الْمُؤْمِنُونَ إِخْوَةٌ
            </div>
            <h2
              className={`${dispCls(locale)} mt-4 text-2xl leading-snug font-bold`}
            >
              {L({ bn: 'খাদেম অ্যাকাউন্ট', en: 'Khadim Account' })}
            </h2>
            <p className="muted mt-3 text-[13px] leading-relaxed">
              {L({
                bn: 'দানের ইতিহাস ও রসিদ',
                en: 'Donation history and receipts',
              })}
            </p>
          </div>
        </div>
        <div className="p-8 sm:p-10">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
