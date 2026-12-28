import { GallerySection } from '@/components/template/sections/gallery';
import { API_ENABLED } from '@/lib/api';
import { albumsToGallery } from '@/lib/template-adapters';
import { contentRepository } from '@/features/content/repository';
import { galleryRepository } from '@/features/gallery/repository';
import type { Locale } from '@/i18n/routing';

export default async function GalleryPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const [items, sectionHeadings, galleryMedia] = await Promise.all([
    API_ENABLED ? galleryRepository.albums().then(albumsToGallery) : Promise.resolve(undefined),
    contentRepository.sectionHeadings(),
    contentRepository.galleryMedia(),
  ]);
  return (
    <GallerySection
      locale={locale}
      standalone
      items={items}
      heading={sectionHeadings.gallery.heading}
      media={galleryMedia}
    />
  );
}
