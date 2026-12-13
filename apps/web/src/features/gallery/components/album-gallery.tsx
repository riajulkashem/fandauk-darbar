'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight } from 'lucide-react';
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
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const isOpen = active !== null;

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

  // Focus management: move focus into the dialog on open, trap Tab
  // inside it, and return focus to the opener on close (final plan §5.9).
  useEffect(() => {
    if (!isOpen) return;
    closeRef.current?.focus();
    return () => openerRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (active === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'Tab') {
        const focusables = dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled])',
        );
        if (!focusables || focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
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
            onClick={(e) => {
              openerRef.current = e.currentTarget;
              setActive(index);
            }}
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
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={current.label}
          className="fixed inset-0 z-50 flex flex-col bg-night/97 text-bg"
        >
          <div className="flex items-center justify-between px-4 py-3 sm:px-8">
            <p className="tabular-nums text-bg/70">
              {t('counter', { current: (active ?? 0) + 1, total: items.length })}
            </p>
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              aria-label={t('close')}
              className="inline-flex min-h-11 items-center rounded-full border border-accent/50 px-4 hover:border-accent hover:text-accent"
            >
              {t('close')}
            </button>
          </div>

          <div className="flex flex-1 items-center gap-2 px-4 pb-6 sm:px-8">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label={t('prev')}
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-accent/50 hover:border-accent hover:text-accent"
            >
              <ChevronLeft aria-hidden="true" className="h-6 w-6" />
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
              aria-label={t('next')}
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-accent/50 hover:border-accent hover:text-accent"
            >
              <ChevronRight aria-hidden="true" className="h-6 w-6" />
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
