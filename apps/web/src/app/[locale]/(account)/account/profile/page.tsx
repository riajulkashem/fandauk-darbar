import { getTranslations } from 'next-intl/server';
import { PatternDivider } from '@/components/ui/pattern-divider';
import { ProfileSettings } from '@/features/donor-area/components/profile-settings';
import type { Locale } from '@/i18n/routing';

/** Self-service profile + password settings (donor area). */
export default async function AccountProfilePage({
  params,
}: PageProps<'/[locale]/account/profile'>) {
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: 'accountProfile' });
  return (
    <div className="mx-auto max-w-5xl px-4 pt-10 pb-20 sm:px-6">
      <h1 className="text-2xl font-bold">{t('title')}</h1>
      <PatternDivider className="my-5 max-w-xs" />
      <ProfileSettings surface="account" />
    </div>
  );
}
