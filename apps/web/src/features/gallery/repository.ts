import { getAlbumById, getAlbums } from './mock';
import type { Album } from './types';

/** Data seam (final plan §7): pages import this repository, never mock.ts. */
export interface GalleryRepository {
  albums(): Promise<Album[]>;
  albumById(id: string): Promise<Album | null>;
}

export const galleryRepository: GalleryRepository = {
  albums: getAlbums,
  albumById: getAlbumById,
};
