import { getTranslations } from 'next-intl/server';

export default async function HomePage({
  params,
}: PageProps<'/[locale]'>) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'home' });

  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-bold sm:text-4xl">{t('title')}</h1>
      <p className="max-w-2xl text-base leading-8">{t('subtitle')}</p>
      <p className="text-sm text-emerald-950/60">{t('structureNote')}</p>
    </section>
  );
}
