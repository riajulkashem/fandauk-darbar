import { GallerySection } from '@/components/template/sections/gallery';
import type { Locale } from '@/i18n/routing';

/**
 * Legacy album URLs land on the template gallery (the template has no
 * album detail route — items open in the lightbox instead).
 */
export default async function AlbumPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  return <GallerySection locale={locale} standalone />;
}
