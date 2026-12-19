'use client';

/**
 * Tasbih panel — exact port of the template's tasbihPanel(): phrase
 * pills, target pills + custom target, SVG progress ring around the
 * big .tas-btn circle, haptic/visual tick + player blip, lifetime
 * and cycle chips. Persistence migrates the previous Next shape.
 */
import { useEffect, useState } from 'react';
import type { Locale } from '@/i18n/routing';
import { TAS_PHRASES } from '@/lib/template-data';
import type { TasbihDhikr } from '../types';
import { bnD, tNum } from '@/lib/template';
import { TplIcon } from '@/components/template/tpl-icon';
import { fdsToast } from '@/components/template/toast';

const STORAGE_KEY = 'darbar-tasbih';
const TARGETS = [33, 99, 100, 1000];
const CIRCUMFERENCE = 2 * Math.PI * 104;

interface TasbihState {
  phraseIndex: number;
  count: number;
  total: number;
  cycles: number;
  target: number;
}

const DEFAULT_STATE: TasbihState = {
  phraseIndex: 0,
  count: 0,
  total: 0,
  cycles: 0,
  target: 33,
};

function loadState(): TasbihState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<TasbihState> & {
      dhikrIndex?: number;
      rounds?: number;
    };
    const target =
      typeof parsed.target === 'number' && parsed.target > 0
        ? Math.min(100000, parsed.target)
        : 33;
    const cycles = Number(parsed.cycles ?? parsed.rounds ?? 0);
    const count = Number(parsed.count ?? 0);
    return {
      phraseIndex: Number(parsed.phraseIndex ?? parsed.dhikrIndex ?? 0),
      count,
      total: Number(parsed.total ?? count + cycles * target),
      cycles,
      target,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function TasbihCounter({
  locale,
  dhikrs,
}: {
  locale: Locale;
  /** API mode: repository dhikrs; mock mode keeps template phrases. */
  dhikrs?: TasbihDhikr[];
}) {
  const phrases =
    dhikrs && dhikrs.length > 0
      ? dhikrs.map((d) => ({ ar: d.arabic, bn: d.name.bn, en: d.name.en }))
      : TAS_PHRASES;
  const [state, setState] = useState<TasbihState>(DEFAULT_STATE);
  const [loaded, setLoaded] = useState(false);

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

  const phrase =
    phrases[state.phraseIndex] ?? phrases[0];
  const bn = locale === 'bn';
  const fmt = (n: number) => (bn ? bnD(n) : String(n));

  function blip(freq: number, dur: number, vol: number) {
    window.dispatchEvent(
      new CustomEvent('fds:tas-blip', { detail: { freq, dur, vol } }),
    );
  }

  function tap() {
    if (!loaded) return;
    if (navigator.vibrate) {
      try {
        navigator.vibrate(8);
      } catch {
        // vibrate unsupported
      }
    }
    blip(720 + Math.random() * 60, 0.05, 0.07);
    let count = state.count + 1;
    const total = state.total + 1;
    let cycles = state.cycles;
    if (count >= state.target) {
      cycles += 1;
      blip(660, 0.25, 0.12);
      window.setTimeout(() => blip(880, 0.35, 0.12), 140);
      fdsToast(
        bn
          ? `মাশাআল্লাহ! ${fmt(state.target)} পূর্ণ — নতুন চক্র শুরু`
          : `MashaAllah! ${state.target} complete — new cycle begins`,
        'ok',
      );
      count = 0;
    }
    update({ ...state, count, total, cycles });
  }

  return (
    <div className="text-center">
      <div className="mb-4 flex flex-wrap justify-center gap-2">
        {phrases.map((p, i) => (
          <button
            key={p.en}
            className={`jump-pill${i === state.phraseIndex ? ' on' : ''}`}
            onClick={() => update({ ...state, phraseIndex: i })}
          >
            {bn ? p.bn : p.en}
          </button>
        ))}
      </div>
      <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
        <span className="muted text-[12px] font-bold">
          {bn ? 'লক্ষ্য:' : 'Target:'}
        </span>
        {TARGETS.map((t) => (
          <button
            key={t}
            className={`jump-pill${state.target === t ? ' on' : ''}`}
            onClick={() => update({ ...state, target: t, count: 0 })}
          >
            {fmt(t)}
          </button>
        ))}
        <input
          className="inp !w-24 !py-1.5 !text-[13px]"
          type="number"
          min="1"
          max="100000"
          placeholder={bn ? 'কাস্টম' : 'custom'}
          aria-label="custom target"
          onChange={(e) => {
            const v = Math.round(Number(e.target.value) || 0);
            if (v > 0)
              update({
                ...state,
                target: Math.min(100000, v),
                count: 0,
              });
          }}
        />
      </div>

      <div className="relative inline-block">
        <svg
          width="260"
          height="260"
          viewBox="0 0 260 260"
          className="pointer-events-none absolute"
          style={{
            left: '50%',
            top: '50%',
            transform: 'translate(-50%,-50%)',
          }}
          aria-hidden="true"
        >
          <circle
            cx="130"
            cy="130"
            r="104"
            fill="none"
            stroke="var(--glass-border)"
            strokeWidth="7"
          />
          <circle
            id="tas-ring"
            cx="130"
            cy="130"
            r="104"
            fill="none"
            stroke="var(--accent-gold)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE.toFixed(1)}
            strokeDashoffset={(
              CIRCUMFERENCE *
              (1 - state.count / state.target)
            ).toFixed(1)}
            transform="rotate(-90 130 130)"
            style={{ transition: 'stroke-dashoffset .2s' }}
          />
        </svg>
        <button
          className="tas-btn"
          onClick={tap}
          id="tas-btn"
          aria-label="count tasbih"
          disabled={!loaded}
        >
          <div
            className="gold-text font-ar px-6 text-[22px] leading-tight"
            dir="rtl"
            id="tas-ar"
          >
            {phrase.ar}
          </div>
          <div
            className="font-enD mt-1 text-5xl font-bold tabular-nums"
            id="tas-count"
          >
            {fmt(state.count)}
          </div>
          <div className="muted mt-1 text-[11px] font-bold" id="tas-of">
            / {fmt(state.target)}
          </div>
        </button>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          className="btn-soft"
          onClick={() => {
            update({ ...state, count: 0 });
            fdsToast(
              bn ? 'তসবিহ রিসেট হয়েছে' : 'Tasbih reset',
              'info',
            );
          }}
        >
          <TplIcon name="reset" size={15} />{' '}
          {bn ? 'রিসেট' : 'Reset'}
        </button>
        <span className="chip cat-gold">
          <TplIcon name="beads" size={13} />{' '}
          {bn ? 'মোট জিকির' : 'Lifetime'}:{' '}
          <b id="tas-total">{tNum(locale, state.total)}</b>
        </span>
        <span className="chip cat-emer">
          {bn ? 'পূর্ণ চক্র' : 'Cycles'}:{' '}
          <b id="tas-cycles">{tNum(locale, state.cycles)}</b>
        </span>
      </div>
      <div className="muted mt-4 text-[11.5px]">
        {bn
          ? 'বৃত্তে ট্যাপ করুন — প্রতি গণনায় কম্পন ও শব্দ (প্লেয়ার চালু থাকলে)। লক্ষ্য পূর্ণ হলে নতুন চক্র শুরু হয়।'
          : 'Tap the circle — haptic tick each count (with sound while the player runs). A new cycle begins at target.'}
      </div>
    </div>
  );
}
