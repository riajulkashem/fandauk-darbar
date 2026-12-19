'use client';

/**
 * Duas panel — exact port of the template's duasPanel() accordion
 * over the template's DUAS data.
 */
import { useState } from 'react';
import type { Locale } from '@/i18n/routing';
import { DUAS } from '@/lib/template-data';
import { bnD, loc } from '@/lib/template';
import { TplIcon } from '@/components/template/tpl-icon';
import type { DuaCategory } from '../types';

export function DuasPanel({
  locale,
  duas,
}: {
  locale: Locale;
  /** API mode: repository categories flattened to the template shape. */
  duas?: DuaCategory[];
}) {
  const L = (v: { bn: string; en: string }) => loc(v, locale);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const items =
    duas && duas.length > 0
      ? duas.flatMap((c) =>
          c.items.map((d) => ({
            t: c.title,
            ar: d.arabic,
            tr: { bn: d.transliteration ?? '', en: d.transliteration ?? '' },
            m: d.translation,
            ref: { bn: d.source ?? '', en: d.source ?? '' },
          })),
        )
      : DUAS;

  return (
    <div className="space-y-3">
      {items.map((d, i) => {
        const open = openIndex === i;
        return (
          <div key={i} className="glass-soft overflow-hidden rounded-2xl">
            <button
              className="flex w-full items-center gap-3 p-4 text-left"
              onClick={() => setOpenIndex(open ? null : i)}
              aria-expanded={open}
            >
              <span
                className="font-enD flex h-9 w-9 flex-none items-center justify-center rounded-xl text-[13px] font-bold"
                style={{
                  background: 'var(--secondary)',
                  border: '1px solid var(--glass-border)',
                  color: 'var(--accent-champagne)',
                }}
              >
                {locale === 'bn' ? bnD(i + 1) : i + 1}
              </span>
              <span className="flex-1 text-[14px] font-bold">
                {L(d.t)}
              </span>
              <span
                className="muted transition-transform"
                id={`dua-chev-${i}`}
                style={open ? { transform: 'rotate(180deg)' } : undefined}
              >
                <TplIcon name="chevD" size={16} />
              </span>
            </button>
            <div
              className={open ? 'dua-body px-4 pb-4' : 'dua-body hidden px-4 pb-4'}
              id={`dua-b-${i}`}
            >
              <div
                className="gold-text font-ar text-right text-[21px] leading-[2]"
                dir="rtl"
                lang="ar"
              >
                {d.ar}
              </div>
              <div className="muted mt-2 text-[12.5px] italic">
                {L(d.tr)}
              </div>
              <div className="mt-2 text-[13.5px] leading-relaxed">
                {L(d.m)}
              </div>
              <span className="chip cat-gold mt-3">
                <TplIcon name="book" size={12} /> {L(d.ref)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
