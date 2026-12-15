import { NoticesSection } from '@/components/template/sections/notices';
import { API_ENABLED } from '@/lib/api';
import { noticesToTpl } from '@/lib/template-adapters';
import { contentRepository } from '@/features/content/repository';
import type { Locale } from '@/i18n/routing';

export default async function NoticesPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const notices = API_ENABLED
    ? noticesToTpl(await contentRepository.notices.list())
    : undefined;
  return <NoticesSection locale={locale} standalone notices={notices} />;
}
