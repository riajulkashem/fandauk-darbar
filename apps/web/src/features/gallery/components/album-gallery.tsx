'use client';

import { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { MediaTile } from './media-tile';
import type { MediaKind, MediaTone } from '../types';

export interface GalleryItemView {
  id: string;
  kind: MediaKind;
  label: string;
  durationLabel?: string;
  guardianConsent: boolean;
  tone: MediaTone;
}

/** Album media grid + accessible lightbox (keyboard: Esc / ← / →). */
export function AlbumGallery({
  items,
  consentLabel,
}: {
  items: GalleryItemView[];
  consentLabel: string;
}) {
  const t = useTranslations('galleryPage');
  const [active, setActive] = useState<number | null>(null);

  const close = useCallback(() => setActive(null), []);
  const step = useCallback(
    (delta: number) =>
      setActive((current) =>
        current === null
          ? current
          : (current + delta + items.length) % items.length,
      ),
    [items.length],
  );

  useEffect(() => {
    if (active === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, close, step]);

  const current = active !== null ? items[active] : null;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, index) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActive(index)}
            aria-label={item.label}
            className="block w-full text-left"
          >
            <MediaTile
              kind={item.kind}
              tone={item.tone}
              label={item.label}
              durationLabel={item.durationLabel}
              consentLabel={item.guardianConsent ? consentLabel : undefined}
            />
          </button>
        ))}
      </div>

      {current ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.label}
          className="fixed inset-0 z-50 flex flex-col bg-forest-deep/97 text-paper"
        >
          <div className="flex items-center justify-between px-4 py-3 sm:px-8">
            <p className="tabular-nums text-paper/70">
              {t('counter', { current: (active ?? 0) + 1, total: items.length })}
            </p>
            <button
              type="button"
              onClick={close}
              aria-label={t('close')}
              className="inline-flex min-h-11 items-center rounded-full border border-paper/40 px-4 hover:border-brass hover:text-brass"
            >
              {t('close')}
            </button>
          </div>

          <div className="flex flex-1 items-center gap-2 px-4 pb-6 sm:px-8">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="‹"
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-paper/40 text-xl hover:border-brass hover:text-brass"
            >
              ‹
            </button>
            <div className="mx-auto w-full max-w-4xl">
              <MediaTile
                key={current.id}
                kind={current.kind}
                tone={current.tone}
                label={current.label}
                durationLabel={current.durationLabel}
                consentLabel={current.guardianConsent ? consentLabel : undefined}
                className="aspect-[16/9]"
              />
              <p className="mt-4 text-center font-display text-lg">
                {current.label}
              </p>
            </div>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="›"
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-paper/40 text-xl hover:border-brass hover:text-brass"
            >
              ›
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
