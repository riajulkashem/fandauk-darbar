'use client';

/**
 * Hero section — exact port of the template's heroSec(): bismillah,
 * chips, gold-gradient title, CTAs, count-up stats, shamsa + today
 * card, daily routine strip, rotating Malfuzat quote, jump pills.
 */
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { Locale } from '@/i18n/routing';
import { loc, tFmtDate, tFmtTime, tHijriLabel } from '@/lib/template';
import type { HeroContent, HeroRoutineItem } from '@/features/content/types';
import { parseISODate } from '@/features/islamic-tools/prayer';
import { withLocale } from '@/lib/utils';
import { ShamsaSvg } from '../art';
import { Corners, StatCell, dispCls } from '../primitives';
import { TplIcon } from '../tpl-icon';

const JUMPS: Array<[string, string, string, string]> = [
  ['about', '০১', 'সিলসিলা', 'Lineage'],
  ['history', '০২', 'ইতিহাস', 'History'],
  ['mahfil', '০৩', 'মাহফিল', 'Mahfil'],
  ['donate', '০৪', 'দান', 'Donate'],
  ['institutions', '০৫', 'প্রতিষ্ঠান', 'Welfare'],
  ['activities', '০৬', 'সফর', 'Safar'],
  ['gallery', '০৭', 'গ্যালারি', 'Gallery'],
  ['notices', '০৮', 'নোটিশ', 'Notices'],
  ['tools', '০৯', 'টুলস', 'Tools'],
  ['membership', '১০', 'সদস্যপদ', 'Membership'],
  ['contact', '১১', 'যোগাযোগ', 'Contact'],
];

const CTA_ICONS: Record<string, string> = {
  '/donate': 'heart',
  '/mahfil': 'cal',
  '/mahfil/book': 'cal',
  '/tools': 'compass',
};

function hasText(v?: { bn?: string; en?: string } | null): boolean {
  return Boolean(v?.bn?.trim() || v?.en?.trim());
}

function routineDecimal(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h || 0) + (m || 0) / 60;
}

/** Default localized time label from "HH:MM" (e.g. ভোর ৫:১০ / 5:10 AM);
 *  items may carry an explicit timeLabel override instead. */
function autoTimeLabel(time: string, locale: Locale): string {
  const f = tFmtTime(locale, routineDecimal(time));
  return locale === 'bn' ? `${f.per} ${f.hm}` : `${f.hm} ${f.per}`;
}

function routineState(
  now: Date,
  items: HeroRoutineItem[],
): Array<'active' | 'next' | ''> {
  const nh = now.getHours() + now.getMinutes() / 60;
  return items.map((r) => {
    const t = routineDecimal(r.time);
    const active = nh >= t && nh < t + 0.75;
    const next =
      !active &&
      nh < t &&
      items.every((x) => routineDecimal(x.time) <= nh || x === r);
    return active ? 'active' : next ? 'next' : '';
  });
}

export function HeroSection({
  locale,
  todayISO,
  hero,
}: {
  locale: Locale;
  /** Asia/Dhaka date (YYYY-MM-DD) from the server — deterministic SSR. */
  todayISO: string;
  hero: HeroContent;
}) {
  const L = (v: string | { bn?: string; en?: string } | null | undefined) =>
    loc(v, locale);
  const quotes = hero.quotes;
  const routineItems = hero.routine.items;
  const [quoteIndex, setQuoteIndex] = useState(0);
  // Start null so SSR and the first client render agree; the live
  // clock (routine active/next states) fills in after mount.
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- live clock sync on mount
    setNow(new Date());
    const timers: number[] = [
      window.setInterval(() => setNow(new Date()), 30000),
    ];
    if (quotes.length > 1) {
      timers.push(
        window.setInterval(
          () => setQuoteIndex((i) => (i + 1) % quotes.length),
          8000,
        ),
      );
    }
    return () => timers.forEach((t) => window.clearInterval(t));
  }, [quotes.length]);

  const states = useMemo(
    () =>
      now
        ? routineState(now, routineItems)
        : routineItems.map(() => '' as const),
    [now, routineItems],
  );
  const quote = quotes.length ? quotes[quoteIndex % quotes.length] : null;
  const hjLabel = tHijriLabel(locale, parseISODate(todayISO));

  const jump = (target: string) => {
    const el = document.getElementById(target);
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <section id="sec-home" className="relative pt-8 pb-10 sm:pt-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="text-center" data-hero>
          <div
            className="gold-text font-ar text-2xl sm:text-3xl"
            dir="rtl"
            lang="ar"
          >
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </div>
          <div className="orn mt-2.5 mb-7 text-xs">۞</div>
        </div>

        <div className="grid items-center gap-10 lg:grid-cols-[1.25fr_.75fr]">
          <div>
            {hasText(hero.badges.location) || hasText(hero.badges.established) ? (
              <div className="mb-4 flex flex-wrap items-center gap-2" data-hero>
                {hasText(hero.badges.location) ? (
                  <span className="chip cat-gold">
                    <TplIcon name="pin" size={13} /> {L(hero.badges.location)}
                  </span>
                ) : null}
                {hasText(hero.badges.established) ? (
                  <span className="chip cat-emer">
                    <span className="pulse-dot" />
                    {L(hero.badges.established)}
                  </span>
                ) : null}
              </div>
            ) : null}
            <h1
              className={`${dispCls(locale)} text-[2.4rem] ${locale === 'bn' ? 'leading-[1.65] pb-[0.06em] font-normal' : 'leading-[1.15] font-bold'} sm:text-6xl`}
              data-hero
            >
              {L(hero.title) || L({ bn: 'ফান্দাউক', en: 'Fandauk' })}{' '}
              <span className="gold-grad">
                {L(hero.titleAccent) ||
                  L({ bn: 'দরবার শরীফ', en: 'Darbar Sharif' })}
              </span>
            </h1>
            {hasText(hero.subtitle) ? (
              <p
                className="muted mt-4 max-w-xl text-[15.5px] leading-relaxed sm:text-lg"
                data-hero
              >
                {L(hero.subtitle)}
              </p>
            ) : null}
            {hero.ctas.length ? (
              <div className="mt-7 flex flex-wrap gap-3" data-hero>
                {hero.ctas.map((cta, i) => {
                  const primary = cta.primary ?? i === 0;
                  const cls = primary
                    ? 'btn-gold !px-7 !py-3.5 text-[15px]'
                    : i === 1
                      ? 'btn-line !px-6 !py-3 text-[15px]'
                      : 'btn-soft !py-3';
                  return (
                    <Link
                      key={`${cta.href}-${i}`}
                      href={withLocale(locale, cta.href)}
                      className={cls}
                    >
                      <TplIcon
                        name={CTA_ICONS[cta.href] ?? 'star'}
                        size={primary ? 18 : 17}
                      />{' '}
                      {L(cta.label)}
                    </Link>
                  );
                })}
              </div>
            ) : null}
            {hero.stats.length ? (
              <div
                className={`mt-9 grid grid-cols-2 gap-3 ${
                  hero.stats.length >= 4
                    ? 'sm:grid-cols-4'
                    : hero.stats.length === 3
                      ? 'sm:grid-cols-3'
                      : 'sm:grid-cols-2'
                }`}
                data-hero
              >
                {hero.stats.map((s, i) => (
                  <StatCell
                    key={i}
                    locale={locale}
                    value={s.value}
                    suffix={s.suffix}
                    label={L(s.label)}
                  />
                ))}
              </div>
            ) : null}
          </div>

          <div className="relative hidden flex-col items-center lg:flex" data-hero>
            <div
              className="pointer-events-none absolute top-4 h-72 w-72 rounded-full blur-3xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(212,175,55,0.18), rgba(31,107,74,0.14) 55%, transparent 75%)',
              }}
            />
            <div className="relative">
              <ShamsaSvg size={330} />
            </div>
            <div className="glass card-hover relative -mt-6 min-w-[220px] rounded-2xl px-6 py-3.5 text-center">
              <Corners />
              <div className="muted text-[10.5px] font-bold tracking-wider uppercase">
                {L({ bn: 'আজ', en: 'Today' })}
              </div>
              <div
                className="mt-1 text-[14.5px] font-bold"
                id="hero-clock"
              >
                {tFmtDate(locale, todayISO)}
              </div>
              <div className="gold-text mt-0.5 text-[12px] font-semibold">
                {hjLabel}
              </div>
            </div>
          </div>
        </div>

        {/* Daily routine */}
        {routineItems.length ? (
        <div
          className="glass relative mt-10 rounded-2xl p-4 sm:p-5"
          data-hero
        >
          <Corners />
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[14px] font-bold">
              <TplIcon name="clock" size={16} className="gold-text" />{' '}
              {L(hero.routine.title) ||
                L({ bn: 'দৈনিক মজলিস রুটিন', en: 'Daily Majlis Routine' })}
            </div>
            {hasText(hero.routine.note) ? (
              <span className="muted text-[11px]">{L(hero.routine.note)}</span>
            ) : null}
          </div>
          <div
            className={`pill-scroll grid grid-cols-2 gap-2.5 overflow-x-auto ${
              routineItems.length >= 5
                ? 'md:grid-cols-5'
                : routineItems.length === 4
                  ? 'md:grid-cols-4'
                  : routineItems.length === 3
                    ? 'md:grid-cols-3'
                    : 'md:grid-cols-2'
            }`}
          >
            {routineItems.map((r, i) => {
              const st = states[i];
              return (
                <div
                  key={`${r.time}-${i}`}
                  className="card-hover relative flex h-full flex-col justify-between overflow-hidden rounded-xl border p-3.5 transition-all"
                  data-routine={i}
                  style={{
                    borderColor:
                      st === 'active'
                        ? 'var(--ok)'
                        : st === 'next'
                          ? 'var(--accent-gold)'
                          : 'var(--glass-border)',
                    background: 'var(--secondary)',
                    boxShadow:
                      st === 'active'
                        ? '0 0 20px rgba(76,195,138,.18)'
                        : st === 'next'
                          ? '0 0 16px rgba(212,175,55,.15)'
                          : 'none',
                  }}
                >
                  {st ? (
                    <span
                      className="inset-x-0 top-0 h-[2px] absolute"
                      style={{
                        background:
                          st === 'active' ? 'var(--ok)' : 'var(--accent-gold)',
                      }}
                    />
                  ) : null}
                  <div className="flex items-center justify-between gap-2">
                    <span className="gold-text text-[10.5px] font-bold tabular-nums">
                      {L(r.timeLabel) || autoTimeLabel(r.time, locale)}
                    </span>
                    <span className="rstat" data-rstat={i}>
                      {st === 'active' ? (
                        <span className="pulse-dot" />
                      ) : st === 'next' ? (
                        <span className="gold-text text-[9px] font-bold tracking-wider">
                          {L({ bn: 'পরবর্তী', en: 'NEXT' })}
                        </span>
                      ) : (
                        ''
                      )}
                    </span>
                  </div>
                  <div className="mt-1.5 text-[13.5px] font-bold">
                    {L(r.name)}
                  </div>
                  <div className="muted mt-0.5 text-[11px] leading-snug">{L(r.desc)}</div>
                </div>
              );
            })}
          </div>
        </div>
        ) : null}

        {/* Rotating Malfuzat quote */}
        {quote ? (
        <div
          className="glass-soft relative mt-4 overflow-hidden rounded-2xl border-l-2 px-5 py-4 sm:px-6"
          style={{ borderLeftColor: 'var(--accent-gold)' }}
          data-hero
        >
          <div className="flex items-start gap-4">
            <span className="gold-text font-enD mt-0.5 text-4xl leading-none opacity-80">
              “
            </span>
            <div className="min-w-0 flex-1">
              <div
                id="quote-text"
                className={`${locale === 'bn' ? 'font-bnD' : 'font-serifE'} text-[16px] leading-relaxed italic sm:text-[18.5px]`}
              >
                {L(quote.text)}
              </div>
              <div
                id="quote-src"
                className="gold-text mt-2 text-[12.5px] font-bold"
              >
                — {L(quote.author)}
              </div>
            </div>
            <div className="flex flex-none flex-col items-end gap-2">
              <span className="muted hidden text-[10.5px] font-bold tracking-wider uppercase sm:block">
                {L({ bn: 'মালফুজাত', en: 'Malfuzat' })}
              </span>
              <div className="flex items-center gap-1.5">
                {quotes.map((_, i) => (
                  <button
                    key={i}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      i === quoteIndex ? 'w-5' : 'w-2 opacity-70 hover:opacity-100'
                    }`}
                    onClick={() => setQuoteIndex(i)}
                    aria-label={`quote ${i + 1}`}
                    style={{
                      background:
                        i === quoteIndex
                          ? 'var(--accent-gold)'
                          : 'var(--glass-border)',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
        ) : null}

        {/* Jump pills */}
        <div
          className="pill-scroll mt-6 flex gap-2 overflow-x-auto pb-2"
          data-hero
        >
          {JUMPS.map(([route, bnNum, bnLabel, enLabel]) => (
            <button
              key={route}
              className="jump-pill"
              onClick={() => jump(`sec-${route}`)}
            >
              <span className="gold-text mr-1 font-bold">
                {locale === 'bn' ? bnNum : String(parseInt(bnNum.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d))), 10)).padStart(2, '0')}
              </span>
              {locale === 'bn' ? bnLabel : enLabel}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
