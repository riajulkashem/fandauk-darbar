import { getTranslations } from 'next-intl/server';

export default async function AdminLayout({
  children,
}: LayoutProps<'/[locale]'>) {
  const t = await getTranslations('admin');

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 border-r border-emerald-950/10 p-4 sm:block">
        <p className="font-semibold">{t('title')}</p>
        <p className="mt-2 text-xs leading-5 text-emerald-950/60">
          {t('structureNote')}
        </p>
      </aside>
      <main className="flex-1 p-4 sm:p-8">{children}</main>
    </div>
  );
}
