import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { MahfilCalendar } from '@/features/mahfil/components/mahfil-calendar';
import { mahfilRepository } from '@/features/mahfil/repository';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';

/** Mahfil calendar (final plan §5.4): list default, month toggle, filters. */
export default async function MahfilPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const page = await getTranslations({ locale, namespace: 'mahfilPage' });
  const mahfils = await mahfilRepository.list();

  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader
        title={nav('mahfil')}
        summary={page('summary')}
        breadcrumbs={[
          { label: nav('home'), href: withLocale(locale, '/') },
          { label: nav('mahfil') },
        ]}
      />
      <MahfilCalendar mahfils={mahfils} locale={locale} />
    </div>
  );
}
