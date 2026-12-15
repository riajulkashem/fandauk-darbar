import { getTranslations } from 'next-intl/server';
import {
  AdminPageHeader,
  RestrictedPanel,
  SectionCard,
  StatusChip,
  TableWrap,
} from '@/features/admin/components/admin-ui';
import { ADMIN_ROLES, canViewModule, visibleModules } from '@/features/admin/access';
import { adminRepository, moduleBlocked } from '@/features/admin/repository';
import { getCurrentAdminRole } from '@/features/admin/session';
import type { AdminModule } from '@/features/admin/types';
import type { Locale } from '@/i18n/routing';
import { formatDate } from '@/lib/format';
import { pickLocalized } from '@/lib/utils';

const ALL_MODULES: AdminModule[] = [
  'dashboard',
  'accounts',
  'donations',
  'mahfil',
  'members',
  'safar',
  'activities',
  'institutions',
  'content',
  'inbox',
  'messages',
  'users',
  'settings',
  'audit',
];

export default async function AdminUsersPage({
  params,
}: PageProps<'/[locale]/admin/users'>) {
  const locale = (await params).locale as Locale;
  const role = await getCurrentAdminRole();
  const t = await getTranslations({ locale, namespace: 'admin' });

  if (moduleBlocked(role, 'users')) {
    return (
      <section>
        <AdminPageHeader title={t('users.title')} summary={t('users.summary')} />
        <RestrictedPanel locale={locale} />
      </section>
    );
  }

  const users = await adminRepository.users(role);

  return (
    <section>
      <AdminPageHeader title={t('users.title')} summary={t('users.summary')} />

      <SectionCard title={t('users.title')}>
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th>{t('users.colName')}</th>
                <th>{t('users.colEmail')}</th>
                <th>{t('users.colRole')}</th>
                <th>{t('users.colStatus')}</th>
                <th>{t('users.colLastLogin')}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} data-status={u.role}>
                  <td className="font-semibold">{pickLocalized(u.name, locale)}</td>
                  <td className="muted">{u.email}</td>
                  <td>
                    <span className="chip cat-gold">{t(`roles.${u.role}`)}</span>
                  </td>
                  <td>
                    <StatusChip
                      label={t(u.status === 'active' ? 'status.active' : 'status.inactive')}
                      tone={u.status === 'active' ? 'ok' : 'err'}
                    />
                  </td>
                  <td className="whitespace-nowrap">
                    {formatDate(locale, new Date(u.lastLoginISO))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      </SectionCard>

      <SectionCard title={t('users.permissionsTitle')}>
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th>{t('users.colModule')}</th>
                {ADMIN_ROLES.map((r) => (
                  <th key={r}>{t(`roles.${r}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ALL_MODULES.map((mod) => (
                <tr key={mod} data-status="">
                  <td className="font-semibold">{t(`nav.${mod}`)}</td>
                  {ADMIN_ROLES.map((r) => (
                    <td key={r}>
                      <StatusChip
                        label={t(canViewModule(r, mod) ? 'users.yes' : 'users.no')}
                        tone={canViewModule(r, mod) ? 'ok' : 'neutral'}
                      />
                    </td>
                  ))}
                </tr>
              ))}
              <tr data-status="">
                <td className="font-semibold">
                  {locale === 'bn' ? 'অর্থের অঙ্ক (হিসাবপত্র)' : 'Money figures (ledger)'}
                </td>
                {ADMIN_ROLES.map((r) => (
                  <td key={r}>
                    <StatusChip
                      label={t(
                        r === 'super_admin' || r === 'accountant' ? 'users.yes' : 'users.no',
                      )}
                      tone={r === 'super_admin' || r === 'accountant' ? 'ok' : 'neutral'}
                    />
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </TableWrap>
        <p className="muted mt-3 text-[12px] leading-5">
          {visibleModules('super_admin').length} / {ALL_MODULES.length} —{' '}
          {locale === 'bn'
            ? 'সুপার অ্যাডমিন সব মডিউল দেখতে পান। ব্যাকএন্ড প্রতিটি অনুরোধে ভূমিকা যাচাই করবে।'
            : 'Super admin can view every module. The backend re-checks the role on every request.'}
        </p>
      </SectionCard>
    </section>
  );
}
