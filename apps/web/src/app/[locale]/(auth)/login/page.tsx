import { getTranslations } from 'next-intl/server';

export default async function LoginPage({
  params,
}: PageProps<'/[locale]/login'>) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'auth' });

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center gap-4 px-4">
      <h1 className="text-2xl font-bold">{t('title')}</h1>
      <div className="flex gap-3">
        <button
          type="button"
          disabled
          className="rounded-full bg-emerald-900 px-5 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          {t('donorLogin')}
        </button>
        <button
          type="button"
          disabled
          className="rounded-full border border-emerald-950/20 px-5 py-2 text-sm font-medium disabled:opacity-60"
        >
          {t('staffLogin')}
        </button>
      </div>
      <p className="text-center text-sm text-emerald-950/60">
        {t('structureNote')}
      </p>
    </main>
  );
}
