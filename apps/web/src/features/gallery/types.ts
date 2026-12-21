import type { Locale } from '@/i18n/routing';

export type AlbumCategory = 'mahfil' | 'safar' | 'institution' | 'other';
export type MediaKind = 'image' | 'video';
export type MediaTone = 'emerald' | 'deep' | 'sand' | 'accent' | 'paper';

export interface GalleryMedia {
  id: string;
  kind: MediaKind;
  label: Record<Locale, string>;
  /** Video length label, e.g. "2:14". */
  durationLabel?: string;
  /** True only when guardian consent was given (PRD) — orphans/students. */
  guardianConsent: boolean;
  tone: MediaTone;
  /** API mode: served file URL (admin thumbnails / public gallery). */
  fileUrl?: string;
}

export interface Album {
  id: string;
  title: Record<Locale, string>;
  year: string;
  category: AlbumCategory;
  media: GalleryMedia[];
}
