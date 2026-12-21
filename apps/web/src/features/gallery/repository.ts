import { apiJson, asList, withApiFallback } from '@/lib/api';
import { getAlbumById, getAlbums } from './mock';
import type { Album, MediaTone } from './types';

/** Data seam: API when NEXT_PUBLIC_USE_API=1, mock demo data otherwise. */
export interface GalleryRepository {
  albums(): Promise<Album[]>;
  albumById(id: string): Promise<Album | null>;
}

interface ApiMedia {
  id: number;
  kind: 'image' | 'video';
  label_bn: string;
  label_en: string;
  duration_label: string;
  guardian_consent: boolean;
  tone: string;
  file: string | null;
}

interface ApiAlbum {
  album_id: string;
  title_bn: string;
  title_en: string;
  year: string;
  category: Album['category'];
  media: ApiMedia[];
}

const mapAlbum = (a: ApiAlbum): Album => ({
  id: a.album_id,
  title: { bn: a.title_bn, en: a.title_en },
  year: a.year,
  category: a.category,
  media: (a.media ?? []).map((m) => ({
    id: String(m.id),
    kind: m.kind,
    label: { bn: m.label_bn, en: m.label_en },
    durationLabel: m.duration_label || undefined,
    guardianConsent: m.guardian_consent,
    tone: m.tone as MediaTone,
    fileUrl: m.file ?? undefined,
  })),
});

async function albumsFromApi(): Promise<Album[]> {
  const data = await apiJson<unknown>('/api/v1/content/gallery-albums/?page_size=200');
  return asList<ApiAlbum>(data).map(mapAlbum);
}

export const galleryRepository: GalleryRepository = {
  albums: () => withApiFallback(albumsFromApi, getAlbums),
  albumById: (id) =>
    withApiFallback(async () => {
      const a = await apiJson<ApiAlbum>(
        `/api/v1/content/gallery-albums/${encodeURIComponent(id)}/`,
      );
      return mapAlbum(a);
    }, () => getAlbumById(id)),
};
