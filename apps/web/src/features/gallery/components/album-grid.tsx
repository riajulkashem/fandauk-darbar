'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArchFrame } from '@/components/ui/arch-frame';
import { ChipButton } from '@/components/ui/chip-button';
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
  const [year, setYear] = useState<string>('all');
  const years = [...new Set(albums.map((a) => a.year))].sort().reverse();
  const visible = albums.filter(
    (a) =>
      (filter === 'all' || a.category === filter) &&
      (year === 'all' || a.year === year),
  );

  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('all')}>
        <ChipButton selected={filter === 'all'} onClick={() => setFilter('all')}>
          {t('all')}
        </ChipButton>
        {CATEGORIES.map((category) => (
          <ChipButton
            key={category}
            selected={filter === category}
            onClick={() => setFilter(category)}
          >
            {t(`categories.${category}`)}
          </ChipButton>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t('year')}>
        <ChipButton selected={year === 'all'} onClick={() => setYear('all')}>
          {t('all')}
        </ChipButton>
        {years.map((y) => (
          <ChipButton
            key={y}
            selected={year === y}
            onClick={() => setYear(y)}
          >
            {y}
          </ChipButton>
        ))}
      </div>

      <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((album) => (
          <li key={album.id}>
            <Link href={album.href} className="group block">
              <ArchFrame
                className={cn(
                  'aspect-[16/10] bg-gradient-to-br',
                  mediaToneClasses[album.coverTone],
                )}
              >
                <div className="absolute inset-0 transition-opacity group-hover:opacity-80">
                  <GeometricPattern />
                </div>
                <span className="absolute bottom-3 left-3 rounded-full bg-bg/90 px-3 py-1 text-xs font-medium text-text">
                  {album.categoryLabel} · {album.year}
                </span>
              </ArchFrame>
              <h2 className="mt-3 font-display text-xl font-semibold text-primary group-hover:underline group-hover:decoration-accent group-hover:underline-offset-4">
                {album.title}
              </h2>
              <p className="text-sm text-text/55">
                {t('mediaCount', { count: album.mediaCount })}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
