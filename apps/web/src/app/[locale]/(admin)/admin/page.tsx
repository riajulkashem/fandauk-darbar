import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { AdminPageHeader } from '@/features/admin/components/admin-ui';
import { DashboardView } from '@/features/admin/components/dashboard-view';
import { getCurrentAdminRole } from '@/features/admin/session';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';

/**
 * Dashboard home — organised per PRD role (see dashboard-view.tsx):
 * super admin oversight, accountant finance workbench, editor
 * publishing workbench, donor's own-records preview.
 */
export default async function AdminHomePage({
  params,
}: PageProps<'/[locale]/admin'>) {
  const locale = (await params).locale as Locale;
  const role = await getCurrentAdminRole();
  const t = await getTranslations({ locale, namespace: 'admin' });

  const quickActions =
    role === 'super_admin' ? (
      <>
        <Link href={withLocale(locale, '/admin/donations')} className="btn-gold !px-4 !py-2 !text-[13px]">
          {t('nav.donations')}
        </Link>
        <Link href={withLocale(locale, '/admin/inbox')} className="btn-soft !px-4 !py-2 !text-[13px]">
          {t('nav.inbox')}
        </Link>
      </>
    ) : role === 'accountant' ? (
      <>
        <Link href={withLocale(locale, '/admin/donations')} className="btn-gold !px-4 !py-2 !text-[13px]">
          {t('dashboard.verificationQueue')}
        </Link>
        <Link href={withLocale(locale, '/admin/accounts')} className="btn-soft !px-4 !py-2 !text-[13px]">
          {t('nav.accounts')}
        </Link>
      </>
    ) : role === 'content_editor' ? (
      <>
        <Link href={withLocale(locale, '/admin/inbox')} className="btn-gold !px-4 !py-2 !text-[13px]">
          {t('nav.inbox')}
        </Link>
        <Link href={withLocale(locale, '/admin/content')} className="btn-soft !px-4 !py-2 !text-[13px]">
          {t('nav.content')}
        </Link>
      </>
    ) : (
      <>
        <Link href={withLocale(locale, '/account/donations')} className="btn-gold !px-4 !py-2 !text-[13px]">
          {t('nav.donations')}
        </Link>
        <Link href={withLocale(locale, '/donate')} className="btn-soft !px-4 !py-2 !text-[13px]">
          {t('viewPublicSite')}
        </Link>
      </>
    );

  return (
    <section>
      <AdminPageHeader
        title={t('dashboard.title')}
        summary={t('dashboard.summary')}
        actions={quickActions}
      />
      <DashboardView locale={locale} role={role} />
    </section>
  );
}
