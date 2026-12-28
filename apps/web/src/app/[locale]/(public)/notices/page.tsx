import { NoticesSection } from '@/components/template/sections/notices';
import { API_ENABLED } from '@/lib/api';
import { noticesToTpl } from '@/lib/template-adapters';
import { contentRepository } from '@/features/content/repository';
import type { Locale } from '@/i18n/routing';

export default async function NoticesPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const [notices, sectionHeadings] = await Promise.all([
    API_ENABLED ? contentRepository.notices.list().then(noticesToTpl) : Promise.resolve(undefined),
    contentRepository.sectionHeadings(),
  ]);
  return (
    <NoticesSection
      locale={locale}
      standalone
      notices={notices}
      heading={sectionHeadings.notices.heading}
    />
  );
}
