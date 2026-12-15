import { GallerySection } from '@/components/template/sections/gallery';
import { API_ENABLED } from '@/lib/api';
import { albumsToGallery } from '@/lib/template-adapters';
import { galleryRepository } from '@/features/gallery/repository';
import type { Locale } from '@/i18n/routing';

export default async function GalleryPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const items = API_ENABLED
    ? albumsToGallery(await galleryRepository.albums())
    : undefined;
  return <GallerySection locale={locale} standalone items={items} />;
}
