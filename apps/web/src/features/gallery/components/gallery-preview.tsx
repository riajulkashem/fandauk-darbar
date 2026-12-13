import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';
import { galleryRepository } from '../repository';
import { MediaTile } from './media-tile';

/** Six arch-framed tiles on Home (final plan §5.1.7), linking to albums. */
export async function GalleryPreview({ locale }: { locale: Locale }) {
  const page = await getTranslations({ locale, namespace: 'galleryPage' });
  const albums = await galleryRepository.albums();
  const items = albums
    .flatMap((album) =>
      album.media.map((media) => ({ album, media })),
    )
    .slice(0, 6);

  return (
    <ul className="grid grid-cols-2 gap-4 lg:grid-cols-3">
      {items.map(({ album, media }) => (
        <li key={media.id}>
          <Link
            href={withLocale(locale, `/gallery/${album.id}`)}
            className="block"
            aria-label={pickLocalized(album.title, locale)}
          >
            <MediaTile
              kind={media.kind}
              tone={media.tone}
              label={pickLocalized(media.label, locale)}
              durationLabel={media.durationLabel}
              consentLabel={
                media.guardianConsent ? page('consentBadge') : undefined
              }
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
