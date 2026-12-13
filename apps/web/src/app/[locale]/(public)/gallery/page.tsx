import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import {
  AlbumGrid,
  type AlbumCardView,
} from '@/features/gallery/components/album-grid';
import { galleryRepository } from '@/features/gallery/repository';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

export default async function GalleryPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const page = await getTranslations({ locale, namespace: 'galleryPage' });
  const common = await getTranslations({ locale, namespace: 'common' });
  const albums = await galleryRepository.albums();

  const cards: AlbumCardView[] = albums.map((album) => ({
    id: album.id,
    title: pickLocalized(album.title, locale),
    year: album.year,
    category: album.category,
    categoryLabel: page(`categories.${album.category}`),
    mediaCount: album.media.length,
    coverTone: album.media[0]?.tone ?? 'emerald',
    href: withLocale(locale, `/gallery/${album.id}`),
  }));

  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader
        title={nav('gallery')}
        summary={`${page('summary')} ${page('albumCount', { count: albums.length })}`}
        breadcrumbs={[
          { label: nav('home'), href: withLocale(locale, '/') },
          { label: nav('gallery') },
        ]}
      />
      <AlbumGrid albums={cards} />
      <p className="mt-10 text-sm text-text/40">{common('sampleNote')}</p>
    </div>
  );
}
