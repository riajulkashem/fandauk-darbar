'use client';

/**
 * Why client: the timeline line-draw + entry reveals animate on scroll
 * (final plan §4). Reduced motion is handled by MotionProvider.
 */
import { motion } from 'motion/react';
import { Reveal } from '@/components/motion/reveal';
import type { Locale } from '@/i18n/routing';
import { pickLocalized } from '@/lib/utils';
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
  return (
    <div className="relative max-w-3xl">
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[2px] bg-sand"
      />
      <motion.div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[2px] origin-top bg-accent"
        initial={{ scaleY: 0 }}
        whileInView={{ scaleY: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.9, ease: 'easeOut' }}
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
              <p className="mt-2 text-text/75">
                {pickLocalized(entry.body, locale)}
              </p>
            </Reveal>
          </li>
        ))}
      </ol>
    </div>
  );
}
