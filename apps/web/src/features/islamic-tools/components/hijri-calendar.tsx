'use client';

/**
 * Hijri panel — exact port of the template's hijriPanel(): Gregorian
 * month grid with Hijri day sub-labels, gold Friday cells, today ring.
 */
import { useState } from 'react';
import { parseISODate } from '../prayer';
import type { Locale } from '@/i18n/routing';
import {
  HMBN,
  HMEN,
  MBN,
  MEN,
  WBN,
  WEN,
  bnD,
  loc,
  tHijri,
} from '@/lib/template';
import { TplIcon } from '@/components/template/tpl-icon';
import { cn } from '@/lib/utils';

export function HijriCalendar({
  locale,
  offsetDays = 0,
  todayISO,
}: {
  locale: Locale;
  offsetDays?: number;
  /** Asia/Dhaka YYYY-MM-DD from the server — deterministic SSR. */
  todayISO: string;
}) {
  const bn = locale === 'bn';
  const L = (v: { bn: string; en: string }) => loc(v, locale);
  const [hijriOffset, setHijriOffset] = useState(0);

  const anchor = parseISODate(todayISO);
  const base = new Date(
    anchor.getFullYear(),
    anchor.getMonth() + hijriOffset,
    1,
  );

  const y = base.getFullYear();
  const m = base.getMonth();
  const dim = new Date(y, m + 1, 0).getDate();
  const first = base.getDay();

  const shifted = (d: Date) =>
    new Date(d.getTime() + offsetDays * 86_400_000);
  const h1 = tHijri(shifted(base));
  const h2 = tHijri(shifted(new Date(y, m, dim)));
  const hLabel = bn
    ? `${HMBN[h1.m - 1]}${h1.m !== h2.m ? ` – ${HMBN[h2.m - 1]}` : ''} ${bnD(h2.y)} হিজরি`
    : `${HMEN[h1.m - 1]}${h1.m !== h2.m ? ` – ${HMEN[h2.m - 1]}` : ''} ${h2.y} AH`;
  const gLabel = bn ? `${MBN[m]} ${bnD(y)}` : `${MEN[m]} ${y}`;
  const week = bn ? WBN : WEN;

  const cells: React.ReactNode[] = [];
  for (let i = 0; i < first; i++) cells.push(<div key={`b${i}`} />);
  for (let d = 1; d <= dim; d++) {
    const dt = new Date(y, m, d);
    const hj = tHijri(shifted(dt));
    const cellISO = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const isToday = cellISO === todayISO;
    const isFri = dt.getDay() === 5;
    cells.push(
      <div
        key={d}
        className={cn(
          'relative rounded-xl p-2 text-center',
          isToday && 'sel-ring',
        )}
        style={{
          background: isFri
            ? 'rgba(212,175,55,.09)'
            : 'var(--secondary)',
          border: '1px solid var(--glass-border)',
        }}
      >
        <div className={cn('text-[14px] font-bold', isFri && 'gold-text')}>
          {bn ? bnD(d) : d}
        </div>
        <div className="muted text-[10px]">{bn ? bnD(hj.d) : hj.d}</div>
        {isToday ? (
          <span
            className="absolute -top-1.5 -right-1.5 h-3 w-3 rounded-full"
            style={{ background: 'var(--accent-gold)' }}
          />
        ) : null}
      </div>,
    );
  }

  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-3">
        <button
          className="icon-btn"
          onClick={() => setHijriOffset((v) => v - 1)}
          aria-label="previous month"
        >
          <TplIcon name="arrL" size={16} />
        </button>
        <div className="text-center">
          <div className="text-[16px] font-bold">{hLabel}</div>
          <div className="muted mt-0.5 text-[12px]">{gLabel}</div>
        </div>
        <button
          className="icon-btn"
          onClick={() => setHijriOffset((v) => v + 1)}
          aria-label="next month"
        >
          <TplIcon name="arrR" size={16} />
        </button>
      </div>
      <div className="muted mb-4 text-center text-[11px]">
        {L({
          bn: 'উম্মুল কুরা পঞ্জিকা অনুসারে (ব্রাউজার Intl; ব্যর্থ হলে গাণিতিক রূপান্তর)',
          en: 'Per Umm al-Qura calendar (browser Intl, arithmetic fallback)',
        })}
      </div>
      <div className="mb-2 grid grid-cols-7 gap-1.5">
        {week.map((w) => (
          <div
            key={w}
            className="muted py-1 text-center text-[11px] font-bold"
          >
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">{cells}</div>
      <div className="muted mt-4 flex justify-center gap-4 text-[11px]">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ background: 'var(--accent-gold)' }}
          />
          {L({ bn: 'আজ', en: 'Today' })}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded"
            style={{ background: 'rgba(212,175,55,.35)' }}
          />
          {L({ bn: 'জুমআ', en: 'Jumuah' })}
        </span>
      </div>
    </div>
  );
}
