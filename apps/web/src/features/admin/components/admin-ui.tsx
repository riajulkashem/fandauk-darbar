import type { ReactNode } from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Lock, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import type { Locale } from '@/i18n/routing';
import { cn } from '@/lib/utils';

/**
 * Shared admin building blocks (server components): page header, KPI
 * cards, section cards, status chips and the restricted-access panel.
 * Traditional dashboard styling — flat white cards, dense tables —
 * via the `.admin-root` skin in globals.css plus local utilities.
 */

export function AdminPageHeader({
  title,
  summary,
  actions,
}: {
  title: string;
  summary?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[22px] font-bold tracking-tight">{title}</h1>
        {summary ? (
          <p className="mt-1 max-w-3xl text-[13.5px] leading-6" style={{ color: 'var(--adm-mute)' }}>
            {summary}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2 pt-1">{actions}</div> : null}
    </div>
  );
}

export type StatTone = 'emerald' | 'amber' | 'gold' | 'rose' | 'sky' | 'slate';

const STAT_TONE_CLASS: Record<StatTone, string> = {
  emerald: 'bg-[#e7f6ec] text-[#0f7a3d]',
  amber: 'bg-[#fdf3e0] text-[#9a5e0e]',
  gold: 'bg-[#fdf6dd] text-[#8a6a14]',
  rose: 'bg-[#fdecea] text-[#b23a28]',
  sky: 'bg-[#e8f1fb] text-[#20648c]',
  slate: 'bg-[#eef2f1] text-[#51645a]',
};

export type DeltaTone = 'good' | 'bad' | 'warn' | 'neutral';

const DELTA_CLASS: Record<DeltaTone, string> = {
  good: 'bg-[#e7f6ec] text-[#0f7a3d]',
  bad: 'bg-[#fdecea] text-[#b23a28]',
  warn: 'bg-[#fdf3e0] text-[#9a5e0e]',
  neutral: 'bg-[#eef2f1] text-[#51645a]',
};

const SPARK_COLOR: Record<DeltaTone, string> = {
  good: '#12805c',
  bad: '#c0392b',
  warn: '#d97706',
  neutral: '#64748b',
};

/** Tiny trend line from the real series (server-rendered SVG, no chart lib). */
function Sparkline({ data, color }: { data: number[]; color: string }) {
  if (data.length < 2) return null;
  const w = 88;
  const h = 28;
  const pad = 3;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const points = data
    .map((v, i) => {
      const x = pad + (i / (data.length - 1)) * (w - pad * 2);
      const y = h - pad - ((v - min) / range) * (h - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const last = points.split(' ').pop()!.split(',');
  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className="flex-none"
      aria-hidden="true"
    >
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r="2.5" fill={color} />
    </svg>
  );
}

/**
 * KPI card with governance built in: a defined period, a trend vs the
 * previous period, a sparkline of the real series, and a methodology
 * footnote — never a bare number. `href` makes the whole card a
 * drilldown into the detail module.
 */
export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'emerald',
  period,
  delta,
  deltaDir,
  deltaTone = 'neutral',
  spark,
  sparkTone,
  href,
  alert = false,
  compact = false,
}: {
  label: string;
  value: string;
  /** Methodology / context footnote — how this number is calculated. */
  hint?: string;
  icon?: ReactNode;
  tone?: StatTone;
  /** Period chip, e.g. "All time" or "December 2026" — KPI must be time-bound. */
  period?: string;
  /** Pre-built delta text, e.g. "53% · vs November 2026". */
  delta?: string;
  deltaDir?: 'up' | 'down' | 'flat';
  deltaTone?: DeltaTone;
  spark?: number[];
  sparkTone?: DeltaTone;
  /** Drilldown target module. */
  href?: string;
  /** Attention state: amber left border. */
  alert?: boolean;
  /** Dense variant for CMS headers: smaller padding/value/icon. */
  compact?: boolean;
}) {
  const DeltaIcon =
    deltaDir === 'up' ? TrendingUp : deltaDir === 'down' ? TrendingDown : Minus;
  const inner = (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-[13px] font-semibold" style={{ color: 'var(--adm-mute)' }}>
          {label}
        </p>
        {period ? (
          <span className="rounded-md bg-[#eef2f1] px-1.5 py-0.5 text-[11px] font-semibold" style={{ color: 'var(--adm-mute)' }}>
            {period}
          </span>
        ) : null}
      </div>
      <div className={compact ? 'mt-1 flex items-start justify-between gap-3' : 'mt-2 flex items-start justify-between gap-3'}>
        <p className={compact ? 'text-[20px] leading-6 font-bold tabular-nums' : 'text-[26px] leading-8 font-bold tabular-nums'}>{value}</p>
        {icon ? (
          <span className={`grid flex-none place-items-center rounded-lg ${compact ? 'h-9 w-9' : 'h-11 w-11'} ${STAT_TONE_CLASS[tone]}`}>
            {icon}
          </span>
        ) : null}
      </div>
      {delta || spark ? (
        <div className="mt-3 flex items-end justify-between gap-3">
          {delta ? (
            <span className={cn('inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-bold tabular-nums', DELTA_CLASS[deltaTone])}>
              <DeltaIcon size={13} aria-hidden="true" />
              {delta}
            </span>
          ) : (
            <span />
          )}
          {spark ? <Sparkline data={spark} color={SPARK_COLOR[sparkTone ?? deltaTone]} /> : null}
        </div>
      ) : null}
      {hint ? (
        <p className="mt-2.5 text-[11.5px] leading-5" style={{ color: 'var(--adm-mute)' }}>
          {hint}
        </p>
      ) : null}
    </>
  );

  const cls = cn(
    'block rounded-xl border border-[var(--adm-line)] border-l-4 bg-white shadow-[0_1px_2px_rgba(23,35,29,0.05)]',
    compact ? 'p-4' : 'p-5',
    href && 'transition-colors hover:border-[var(--adm-emerald)] focus-visible:outline-2 focus-visible:outline-[var(--adm-emerald)]',
  );
  const style = { borderLeftColor: alert ? '#d97706' : 'transparent' } as const;

  return href ? (
    <Link href={href} className={cls} style={style}>
      {inner}
    </Link>
  ) : (
    <div className={cls} style={style}>
      {inner}
    </div>
  );
}

export function SectionCard({
  title,
  children,
  actions,
}: {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="mb-6 overflow-hidden rounded-xl border border-[var(--adm-line)] bg-white shadow-[0_1px_2px_rgba(23,35,29,0.05)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--adm-line)] px-5 py-3.5">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {actions ? <div className="flex gap-2">{actions}</div> : null}
      </div>
      <div className="p-5 pt-4">{children}</div>
    </section>
  );
}

export type ChipTone = 'ok' | 'warn' | 'err' | 'gold' | 'neutral';

const TONE_CLASS: Record<ChipTone, string> = {
  ok: 'chip cat-emer',
  warn: 'chip cat-amber',
  err: 'chip cat-rose',
  gold: 'chip cat-gold',
  neutral: 'chip',
};

export function StatusChip({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: ChipTone;
}) {
  return <span className={TONE_CLASS[tone]}>{label}</span>;
}

/** Scrollable wrapper so .tbl tables stay usable on phones. */
export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="overflow-x-auto">{children}</div>;
}

export async function RestrictedPanel({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'admin' });
  return (
    <div className="rounded-xl border border-[var(--adm-line)] bg-white px-6 py-12 text-center shadow-[0_1px_2px_rgba(23,35,29,0.05)]">
      <div
        className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-[#fdecea] text-[#b23a28]"
        aria-hidden="true"
      >
        <Lock size={20} />
      </div>
      <h2 className="text-lg font-bold">{t('restricted.title')}</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-6" style={{ color: 'var(--adm-mute)' }}>
        {t('restricted.text')}
      </p>
    </div>
  );
}
