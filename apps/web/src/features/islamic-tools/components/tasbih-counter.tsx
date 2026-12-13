'use client';

/**
 * Why client: tap counting, vibration and localStorage persistence are
 * browser-only. The counter feels physical (final plan §1/§6):
 * haptic tick, filling ring, soft burst at each completed round.
 */
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { ChipButton } from '@/components/ui/chip-button';
import type { Locale } from '@/i18n/routing';
import { formatNumber } from '@/lib/format';
import { pickLocalized } from '@/lib/utils';
import type { TasbihDhikr } from '../types';

const STORAGE_KEY = 'darbar-tasbih';
const TARGETS = [33, 99, 100];
const CIRCUMFERENCE = 2 * Math.PI * 104;

interface TasbihState {
  dhikrIndex: number;
  count: number;
  rounds: number;
  target: number;
}

const DEFAULT_STATE: TasbihState = {
  dhikrIndex: 0,
  count: 0,
  rounds: 0,
  target: 33,
};

function loadState(): TasbihState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<TasbihState>;
    return {
      dhikrIndex: Number(parsed.dhikrIndex ?? 0),
      count: Number(parsed.count ?? 0),
      rounds: Number(parsed.rounds ?? 0),
      target: TARGETS.includes(parsed.target ?? 33)
        ? (parsed.target as number)
        : 33,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function TasbihCounter({
  dhikrs,
  locale,
}: {
  dhikrs: TasbihDhikr[];
  locale: Locale;
}) {
  const t = useTranslations('tasbihPage');
  const common = useTranslations('common');
  const [state, setState] = useState<TasbihState>(DEFAULT_STATE);
  const [loaded, setLoaded] = useState(false);
  const [burst, setBurst] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Hydration-safe localStorage load (server renders the default state).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- external store sync on mount
    setState(loadState());
    setLoaded(true);
  }, []);

  function update(next: TasbihState) {
    setState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // storage unavailable — counter still works in-memory
    }
  }

  const dhikr = dhikrs[state.dhikrIndex] ?? dhikrs[0];
  const progress = state.target > 0 ? state.count / state.target : 0;

  function tap() {
    if (!loaded || !dhikr) return;
    if ('vibrate' in navigator) navigator.vibrate(12);
    if (state.count + 1 >= state.target) {
      setBurst(true);
      window.setTimeout(() => setBurst(false), 650);
      update({
        ...state,
        count: 0,
        rounds: state.rounds + 1,
      });
    } else {
      update({ ...state, count: state.count + 1 });
    }
  }

  if (!dhikr) return null;

  return (
    <div className="mx-auto max-w-md text-center">
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label={pickLocalized(dhikr.name, locale)}>
        {dhikrs.map((d, i) => (
          <ChipButton
            key={d.id}
            selected={i === state.dhikrIndex}
            onClick={() =>
              update({ ...state, dhikrIndex: i, count: 0 })
            }
          >
            {pickLocalized(d.name, locale)}
          </ChipButton>
        ))}
      </div>
      {dhikr.verify ? (
        <p className="mt-2 text-xs text-text/50">
          <span
            data-verify
            className="inline-flex items-center rounded-full bg-marigold-soft px-2 py-0.5 font-medium text-accent-ink"
          >
            {common('verifyTag')}
          </span>
        </p>
      ) : null}

      <div className="relative mx-auto mt-6 h-64 w-64">
        {burst ? (
          <span
            aria-hidden="true"
            className="absolute inset-0 animate-ping rounded-full bg-marigold/40"
          />
        ) : null}
        <svg viewBox="0 0 240 240" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="120" cy="120" r="104" fill="none" stroke="var(--color-sand)" strokeWidth="10" />
          <circle
            cx="120"
            cy="120"
            r="104"
            fill="none"
            stroke="var(--color-marigold)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
            className="transition-[stroke-dashoffset] duration-150"
          />
        </svg>
        <button
          type="button"
          onClick={tap}
          disabled={!loaded}
          aria-label={t('tapHint')}
          className="absolute inset-6 flex flex-col items-center justify-center rounded-full bg-surface shadow-sm outline-none transition-transform active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-accent-ink disabled:opacity-60"
        >
          <span lang="ar" dir="rtl" className="font-arabic text-2xl leading-relaxed text-primary">
            {dhikr.arabic}
          </span>
          <span aria-live="polite" className="mt-1 font-display text-6xl font-bold tabular-nums text-primary">
            {formatNumber(locale, state.count)}
          </span>
          <span className="mt-1 text-sm text-text/55">
            {t('targetLabel')}: {formatNumber(locale, state.target)}
          </span>
        </button>
      </div>

      <p className="mt-4 text-text/65">
        {t('roundsLabel')}:{' '}
        <span className="font-semibold tabular-nums text-primary">
          {formatNumber(locale, state.rounds)}
        </span>
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <span className="text-sm text-text/60">{t('targetLabel')}:</span>
        {TARGETS.map((target) => (
          <ChipButton
            key={target}
            selected={state.target === target}
            onClick={() => update({ ...state, target, count: 0 })}
          >
            <span className="tabular-nums">{formatNumber(locale, target)}</span>
          </ChipButton>
        ))}
      </div>

      <div className="mt-6">
        {confirmReset ? (
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="text-text/75">{t('resetConfirm')}</span>
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                update({ ...state, count: 0, rounds: 0 });
                setConfirmReset(false);
              }}
            >
              {t('yes')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setConfirmReset(false)}
            >
              {t('no')}
            </Button>
          </div>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => setConfirmReset(true)}>
            {t('reset')}
          </Button>
        )}
      </div>
    </div>
  );
}
