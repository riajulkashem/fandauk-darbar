import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import {
  AlbumGallery,
  type GalleryItemView,
} from '@/features/gallery/components/album-gallery';
import { galleryRepository } from '@/features/gallery/repository';
import { routing, type Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

export async function generateStaticParams() {
  const albums = await galleryRepository.albums();
  return routing.locales.flatMap((locale) =>
    albums.map((album) => ({ locale, albumId: album.id })),
  );
}

export default async function AlbumPage({
  params,
}: PageProps<'/[locale]/gallery/[albumId]'>) {
  const { albumId } = await params;
  const locale = (await params).locale as Locale;
  const album = await galleryRepository.albumById(albumId);
  if (!album) notFound();

  const nav = await getTranslations({ locale, namespace: 'nav' });
  const page = await getTranslations({ locale, namespace: 'galleryPage' });

  const items: GalleryItemView[] = album.media.map((media) => ({
    id: media.id,
    kind: media.kind,
    label: pickLocalized(media.label, locale),
    durationLabel: media.durationLabel,
    guardianConsent: media.guardianConsent,
    tone: media.tone,
  }));

  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader
        title={pickLocalized(album.title, locale)}
        summary={`${album.year} · ${page(`categories.${album.category}`)} · ${page('mediaCount', { count: album.media.length })}`}
        breadcrumbs={[
          { label: nav('home'), href: withLocale(locale, '/') },
          { label: nav('gallery'), href: withLocale(locale, '/gallery') },
          { label: pickLocalized(album.title, locale) },
        ]}
      />
      <AlbumGallery items={items} consentLabel={page('consentBadge')} />
    </div>
  );
}
