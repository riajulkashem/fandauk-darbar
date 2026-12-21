'use client';

/**
 * Why client: the timeline line-draw + entry reveals animate on scroll
 * (final plan §4). Zero-dependency IO + CSS (see reveal.tsx rationale);
 * the global reduced-motion reset in globals.css stills the line.
 */
import { useEffect, useRef, useState } from 'react';
import { Reveal } from '@/components/motion/reveal';
import type { Locale } from '@/i18n/routing';
import { pickLocalized } from '@/lib/utils';
import { RichText } from '@/components/ui/rich-text';
import type { HistoryEntry } from '../types';

export function HistoryTimeline({
  entries,
  locale,
  verifyLabel,
}: {
  entries: HistoryEntry[];
  locale: Locale;
  verifyLabel: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [lineVisible, setLineVisible] = useState(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setLineVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setLineVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className="relative max-w-3xl">
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[2px] bg-sand"
      />
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[2px] origin-top bg-accent"
        style={{
          transform: lineVisible ? 'scaleY(1)' : 'scaleY(0)',
          transition: 'transform 900ms ease-out',
        }}
      />
      <ol className="relative space-y-12 pl-8">
        {entries.map((entry, i) => (
          <li key={entry.id} className="relative">
            <span
              aria-hidden="true"
              className="absolute -left-[2.65rem] top-1.5 h-4 w-4 rounded-full border-4 border-bg bg-marigold"
            />
            <Reveal delay={Math.min(i, 3) * 0.08}>
              <p className="font-medium text-accent-ink">
                {pickLocalized(entry.dateLabel, locale)}
                {entry.verify ? (
                  <span
                    data-verify
                    className="ml-2 inline-flex items-center rounded-full bg-marigold-soft px-2 py-0.5 align-middle text-xs font-medium text-accent-ink"
                  >
                    {verifyLabel}
                  </span>
                ) : null}
              </p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-primary">
                {pickLocalized(entry.title, locale)}
              </h2>
              <RichText html={pickLocalized(entry.body, locale)} className="mt-2 text-text/75 [&_p]:mb-2" />
            </Reveal>
          </li>
        ))}
      </ol>
    </div>
  );
}
