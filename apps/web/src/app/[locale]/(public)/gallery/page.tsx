import { GallerySection } from '@/components/template/sections/gallery';
import type { Locale } from '@/i18n/routing';

export default async function GalleryPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  return <GallerySection locale={locale} standalone />;
}
