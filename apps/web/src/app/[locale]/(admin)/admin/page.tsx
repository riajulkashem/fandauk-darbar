import { getTranslations } from 'next-intl/server';

export default async function AdminHomePage({
  params,
}: PageProps<'/[locale]/admin'>) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin' });

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">{t('title')}</h1>
      <p className="max-w-2xl leading-8">{t('structureNote')}</p>
    </section>
  );
}
