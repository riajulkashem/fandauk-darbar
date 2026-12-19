import { getTranslations } from 'next-intl/server';
import { DEMO_STAFF_BY_ROLE } from '@/features/admin/access';
import { AdminPageHeader, RestrictedPanel } from '@/features/admin/components/admin-ui';
import { moduleBlocked } from '@/features/admin/repository';
import { getCurrentAdminUser, getCurrentAdminRole } from '@/features/admin/session';
import { ProfileSettings } from '@/features/donor-area/components/profile-settings';
import { API_ENABLED } from '@/lib/api';
import type { Locale } from '@/i18n/routing';

/** Own-profile + password settings for signed-in staff. */
export default async function AdminProfilePage({
  params,
}: PageProps<'/[locale]/admin/profile'>) {
  const locale = (await params).locale as Locale;
  const role = await getCurrentAdminRole();
  const t = await getTranslations({ locale, namespace: 'admin' });

  if (moduleBlocked(role, 'profile')) {
    return (
      <section>
        <AdminPageHeader title={t('nav.profile')} />
        <RestrictedPanel locale={locale} />
      </section>
    );
  }

  const meUser = await getCurrentAdminUser();
  // Mock mode: seed the form from the demo staff identity (the client
  // form only reads these initials in mock mode; API mode refetches).
  const demo = API_ENABLED ? null : DEMO_STAFF_BY_ROLE[role];
  return (
    <section>
      <AdminPageHeader title={t('nav.profile')} />
      <ProfileSettings
        surface="admin"
        initialName={meUser.name ?? demo?.name}
        initialEmail={meUser.email ?? demo?.email}
      />
    </section>
  );
}
