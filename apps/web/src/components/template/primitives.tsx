'use client';

/**
 * Template shared builders — ports of secHead/statCell/routeHeader/
 * openModal/toast from docs/design/reference-template.html, with the
 * template's exact class strings.
 */
import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Locale } from '@/i18n/routing';
import { bnD, dispCls, loc, tNum } from '@/lib/template';

export { dispCls };
import { TplIcon } from './tpl-icon';
import type { ToastType } from './toast';

/** Template `corners` — four gold corner accents. */
export function Corners() {
  return (
    <>
      <span className="corner c-tl" />
      <span className="corner c-tr" />
      <span className="corner c-bl" />
      <span className="corner c-br" />
    </>
  );
}

/** Template secHead(n, route, title, sub). */
export function SecHead({
  n,
  title,
  sub,
  locale,
  fullPageHref,
  fullPageLabel,
}: {
  n: number;
  title: ReactNode;
  sub?: ReactNode;
  locale: Locale;
  /** When set (home sections), renders the template "Full page" btn-line. */
  fullPageHref?: string;
  fullPageLabel?: string;
}) {
  const idx =
    locale === 'bn' ? bnD(String(n).padStart(2, '0')) : String(n).padStart(2, '0');
  return (
    <div
      className="mb-8 flex flex-wrap items-end justify-between gap-4"
      data-reveal
    >
      <div>
        <div className="mb-2.5 flex items-center gap-2.5">
          <span className="chip cat-gold font-enD">{idx}</span>
          <span
            className="h-px w-10"
            style={{
              background:
                'linear-gradient(90deg,var(--accent-gold),transparent)',
            }}
          />
        </div>
        <h2
          className={`${dispCls(locale)} text-3xl tracking-tight ${locale === 'bn' ? 'leading-[1.35]' : 'leading-tight'} font-bold sm:text-4xl`}
        >
          {title}
        </h2>
        {sub ? <p className="muted mt-2.5 max-w-2xl text-[14.5px] leading-relaxed">{sub}</p> : null}
      </div>
      {fullPageHref ? (
        <Link
          href={fullPageHref}
          className="btn-line !px-4 !py-2 text-[13px]"
        >
          {fullPageLabel ?? (locale === 'bn' ? 'পূর্ণ পাতা' : 'Full page')}
        </Link>
      ) : null}
    </div>
  );
}

/** Template statCell(v, suf, label) with count-up on view. */
export function StatCell({
  value,
  suffix = '',
  label,
  locale,
}: {
  value: number;
  suffix?: string;
  label: ReactNode;
  locale: Locale;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (reduced) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- static count for reduced motion
      setDisplay(value);
      return;
    }
    let raf = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / 1400);
          const eased = 1 - Math.pow(1 - p, 3);
          setDisplay(Math.round(value * eased));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value]);

  return (
    <div
      ref={ref}
      className="glass card-hover relative flex flex-col items-center justify-center rounded-2xl px-4 py-5 text-center"
    >
      <Corners />
      <div
        className="gold-grad font-enD text-3xl font-bold tabular-nums sm:text-[2.15rem]"
        data-count={value}
        data-suffix={suffix}
      >
        {tNum(locale, display)}
        {suffix}
      </div>
      <div
        className="my-2 h-px w-8"
        style={{
          background:
            'linear-gradient(90deg,transparent,var(--accent-gold),transparent)',
        }}
      />
      <div className="muted text-[12px] font-semibold tracking-wide">{label}</div>
    </div>
  );
}

/** Template routeHeader(kicker, title, sub) for standalone sub-pages. */
export function RouteHeader({
  kicker,
  title,
  sub,
  locale,
  homeHref,
}: {
  kicker: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  locale: Locale;
  homeHref: string;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 pb-2 sm:px-6">
      <Link
        href={homeHref}
        className="btn-soft mb-5 !px-3 !py-1.5 text-[12px]"
      >
        <TplIcon name="arrL" size={14} />{' '}
        {locale === 'bn' ? 'নীড়পাতা' : 'Home'}
      </Link>
      <div>
        <div className="chip cat-gold mb-3">{kicker}</div>
        <h1
          className={`${dispCls(locale)} text-3xl ${locale === 'bn' ? 'leading-[1.35]' : ''} font-bold sm:text-4xl`}
        >
          {title}
        </h1>
        {sub ? (
          <p className="muted mt-2 max-w-2xl text-[14.5px]">{sub}</p>
        ) : null}
        <div className="orn mt-6 text-xs">۞</div>
      </div>
    </div>
  );
}

const MODAL_SIZES = {
  sm: 'max-w-md',
  md: 'max-w-2xl',
  lg: 'max-w-4xl',
  xl: 'max-w-5xl',
} as const;

/** Template openModal(html, size): fixed scrim + glass panel + close btn. */
export function TemplateModal({
  open,
  onClose,
  size = 'md',
  children,
}: {
  open: boolean;
  onClose: () => void;
  size?: keyof typeof MODAL_SIZES;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="modal-ov"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`modal-panel glass ${MODAL_SIZES[size]} modal-in p-6 sm:p-8`}
        role="dialog"
        aria-modal="true"
      >
        <button
          className="icon-btn absolute top-4 right-4 z-10"
          onClick={onClose}
          aria-label="close"
          autoFocus
        >
          <TplIcon name="x" size={16} />
        </button>
        {children}
      </div>
    </div>
  );
}

interface ToastItem {
  id: number;
  msg: string;
  type: ToastType;
}

const TOAST_ICONS: Record<ToastType, string> = {
  ok: 'check',
  warn: 'warn',
  err: 'x',
  info: 'info',
};
const TOAST_COLORS: Record<ToastType, string> = {
  ok: 'var(--ok)',
  warn: 'var(--warn)',
  err: 'var(--err)',
  info: 'var(--info)',
};

/** Template #toast-root: fixed top-right stack, auto-dismiss 3.4s. */
export function ToastRoot() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    let nextId = 1;
    const handler = (e: Event) => {
      const detail = (
        e as CustomEvent<{ msg: string; type?: ToastType }>
      ).detail;
      const id = nextId++;
      setToasts((prev) => [
        ...prev,
        { id, msg: detail.msg, type: detail.type ?? 'ok' },
      ]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3400);
    };
    window.addEventListener('fds-toast', handler);
    return () => window.removeEventListener('fds-toast', handler);
  }, []);

  return (
    <div className="fixed top-20 right-4 z-[100] flex flex-col items-end gap-2">
      {toasts.map((t) => (
        <div key={t.id} className="toast modal-in">
          <span
            style={{ color: TOAST_COLORS[t.type], flex: 'none', marginTop: 1 }}
          >
            <TplIcon name={TOAST_ICONS[t.type]} size={17} />
          </span>
          <span>{t.msg}</span>
        </div>
      ))}
    </div>
  );
}


/** Honest empty state — shown when a section's API list is empty
 *  (mock mode always has demo data, so this is API-mode only). */
export function SectionEmpty({ locale }: { locale: Locale }) {
  return (
    <p className="muted py-10 text-center text-[13.5px]" data-reveal>
      {loc(
        {
          bn: 'এই অংশের তথ্য এখনো প্রকাশ করা হয়নি। নতুন তথ্য প্রকাশ হলে এখানে দেখতে পাবেন।',
          en: 'Nothing has been published in this section yet. New entries will appear here once published.',
        },
        locale,
      )}
    </p>
  );
}
