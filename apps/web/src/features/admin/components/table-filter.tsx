'use client';

/**
 * Why client: live search/status filtering of the server-rendered table
 * below it (rows carry `data-status` for the status filter), with a
 * traditional "showing X of Y" count. Demo data only — phase 3 filters
 * via API queries.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Search } from 'lucide-react';
import { formatNumber } from '@/lib/format';
import type { Locale } from '@/i18n/routing';

export interface FilterOption {
  value: string;
  label: string;
}

export function TableFilter({
  children,
  statusOptions,
}: {
  children: ReactNode;
  statusOptions?: FilterOption[];
}) {
  const t = useTranslations('admin');
  const locale = useLocale() as Locale;
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [counts, setCounts] = useState<{ visible: number; total: number } | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const q = query.trim().toLowerCase();
    const rows = wrap.querySelectorAll<HTMLElement>('tbody tr');
    let visible = 0;
    rows.forEach((row) => {
      const matchesQuery =
        !q || (row.textContent ?? '').toLowerCase().includes(q);
      const rowStatus = row.dataset.status ?? '';
      const matchesStatus = status === 'all' || rowStatus === status;
      row.hidden = !(matchesQuery && matchesStatus);
      if (!row.hidden) visible += 1;
    });
    setCounts({ visible, total: rows.length });
  }, [query, status, children]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
            style={{ color: 'var(--adm-mute)' }}
          />
          <input
            type="search"
            className="inp !pl-9"
            placeholder={t('searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={t('searchPlaceholder')}
          />
        </div>
        {statusOptions && statusOptions.length > 0 ? (
          <select
            className="inp !w-auto"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label={t('allStatuses')}
          >
            <option value="all">{t('allStatuses')}</option>
            {statusOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        ) : null}
        {counts ? (
          <span className="ml-auto text-[12px] font-medium tabular-nums" style={{ color: 'var(--adm-mute)' }}>
            {formatNumber(locale, counts.visible)} / {formatNumber(locale, counts.total)}
          </span>
        ) : null}
      </div>
      <div ref={wrapRef}>{children}</div>
    </div>
  );
}
