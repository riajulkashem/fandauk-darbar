'use client';

/**
 * Why client: month navigation is interactive; grid math is pure
 * (features/islamic-tools/hijri.ts) and unit-tested.
 */
import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Locale } from '@/i18n/routing';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { getHijriMonthGrid } from '../hijri';
import { addDaysISO } from '../prayer';

interface HijriCalendarProps {
  locale: Locale;
  offsetDays: number;
  todayISO: string;
}

export function HijriCalendar({ locale, offsetDays, todayISO }: HijriCalendarProps) {
  const t = useTranslations('hijriPage');
  const [anchorISO, setAnchorISO] = useState(todayISO);

  const grid = useMemo(
    () => getHijriMonthGrid(anchorISO, offsetDays, locale, todayISO),
    [anchorISO, offsetDays, locale, todayISO],
  );

  const signedDays =
    offsetDays > 0
      ? `+${formatNumber(locale, offsetDays)}`
      : formatNumber(locale, offsetDays);

  const navButtonClass =
    'inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-sand bg-surface text-primary hover:border-primary/40';

  return (
    <div className="max-w-xl">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          aria-label="‹"
          onClick={() =>
            setAnchorISO(addDaysISO(grid.monthStartISO, -30))
          }
          className={navButtonClass}
        >
          <ChevronLeft aria-hidden="true" className="h-5 w-5" />
        </button>
        <h2 className="text-center font-display text-2xl font-semibold text-primary">
          {grid.title}
        </h2>
        <button
          type="button"
          aria-label="›"
          onClick={() => setAnchorISO(addDaysISO(grid.monthStartISO, 30))}
          className={navButtonClass}
        >
          <ChevronRight aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>

      {offsetDays !== 0 ? (
        <p className="mt-2 text-center text-sm text-text/60">
          {t('adjustmentNote', { days: signedDays })}
        </p>
      ) : null}

      <div className="mt-5 rounded-[20px] border border-sand bg-surface p-4">
        <div className="grid grid-cols-7 text-center text-sm font-medium text-text/55">
          {grid.weekdayLabels.map((label, i) => (
            <div key={i} className="pb-2">{label}</div>
          ))}
        </div>
        {grid.weeks.map((week, wi) => (
          <div key={wi} className="grid grid-cols-7">
            {week.map((cell) => (
              <div
                key={cell.dateISO}
                title={cell.isToday ? t('todayLabel') : undefined}
                className={cn(
                  'flex aspect-square flex-col items-center justify-center rounded-full',
                  cell.isToday && 'bg-marigold-soft ring-2 ring-marigold',
                )}
              >
                <span
                  className={cn(
                    'tabular-nums',
                    cell.inMonth
                      ? 'font-semibold text-primary'
                      : 'text-text/30',
                  )}
                >
                  {formatNumber(locale, cell.hijriDay)}
                </span>
                <span className="text-[11px] tabular-nums text-text/45">
                  {formatNumber(locale, cell.gregorianDay)}
                </span>
                {cell.isToday ? (
                  <span className="sr-only">{t('todayLabel')}</span>
                ) : null}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
