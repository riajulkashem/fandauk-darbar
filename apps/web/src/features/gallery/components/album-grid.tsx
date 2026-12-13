'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { GeometricPattern } from '@/components/ui/geometric-pattern';
import { cn } from '@/lib/utils';
import { mediaToneClasses } from './media-tile';
import type { AlbumCategory, MediaTone } from '../types';

export interface AlbumCardView {
  id: string;
  title: string;
  year: string;
  category: AlbumCategory;
  categoryLabel: string;
  mediaCount: number;
  coverTone: MediaTone;
  href: string;
}

const CATEGORIES: AlbumCategory[] = ['mahfil', 'safar', 'institution', 'other'];

/** Album index with a simple client-side category filter (sample scale). */
export function AlbumGrid({ albums }: { albums: AlbumCardView[] }) {
  const t = useTranslations('galleryPage');
  const [filter, setFilter] = useState<AlbumCategory | 'all'>('all');
  const visible =
    filter === 'all' ? albums : albums.filter((a) => a.category === filter);

  const chipClass = (selected: boolean) =>
    cn(
      'inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium',
      selected
        ? 'border-forest bg-forest text-white'
        : 'border-sand text-ink/70 hover:border-forest/40',
    );

  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('all')}>
        <button
          type="button"
          onClick={() => setFilter('all')}
          aria-pressed={filter === 'all'}
          className={chipClass(filter === 'all')}
        >
          {t('all')}
        </button>
        {CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => setFilter(category)}
            aria-pressed={filter === category}
            className={chipClass(filter === category)}
          >
            {t(`categories.${category}`)}
          </button>
        ))}
      </div>

      <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((album) => (
          <li key={album.id}>
            <Link href={album.href} className="group block">
              <div
                className={cn(
                  'relative aspect-[16/10] overflow-hidden rounded-3xl bg-gradient-to-br',
                  mediaToneClasses[album.coverTone],
                )}
              >
                <div className="absolute inset-0 transition-opacity group-hover:opacity-80">
                  <GeometricPattern />
                </div>
                <span className="absolute bottom-3 left-3 rounded-full bg-paper/90 px-3 py-1 text-xs font-medium text-ink">
                  {album.categoryLabel} · {album.year}
                </span>
              </div>
              <h2 className="mt-3 font-display text-xl font-semibold text-forest group-hover:underline group-hover:decoration-brass group-hover:underline-offset-4">
                {album.title}
              </h2>
              <p className="text-sm text-ink/55">
                {t('mediaCount', { count: album.mediaCount })}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
