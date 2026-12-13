'use client';

/**
 * Why client: category filter + pagination over the notice list
 * (final plan §5.10). Data arrives serialized from the server page.
 */
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { ChipButton } from '@/components/ui/chip-button';
import { PatternDivider } from '@/components/ui/pattern-divider';
import type { Locale } from '@/i18n/routing';
import { NoticeRow } from './notice-row';
import type { Notice, NoticeCategory } from '../types';

const PAGE_SIZE = 4;
const CATEGORIES: NoticeCategory[] = ['mahfil', 'madrasa', 'meeting', 'general'];

export function NoticeList({
  notices,
  locale,
}: {
  notices: Notice[];
  locale: Locale;
}) {
  const t = useTranslations('noticesPage');
  const [category, setCategory] = useState<NoticeCategory | 'all'>('all');
  const [page, setPage] = useState(1);

  const filtered =
    category === 'all'
      ? notices
      : notices.filter((n) => n.category === category);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  function pickCategory(next: NoticeCategory | 'all') {
    setCategory(next);
    setPage(1);
  }

  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('all')}>
        <ChipButton
          selected={category === 'all'}
          onClick={() => pickCategory('all')}
        >
          {t('all')}
        </ChipButton>
        {CATEGORIES.map((c) => (
          <ChipButton
            key={c}
            selected={category === c}
            onClick={() => pickCategory(c)}
          >
            {t(`categories.${c}`)}
          </ChipButton>
        ))}
      </div>

      {filtered.length > 0 ? (
        <div className="mt-6 max-w-4xl divide-y divide-sand/70">
          {visible.map((notice) => (
            <NoticeRow key={notice.id} notice={notice} locale={locale} />
          ))}
        </div>
      ) : (
        <div className="max-w-2xl py-10 text-center">
          <PatternDivider className="mx-auto max-w-xs" />
          <h2 className="mt-6 font-display text-2xl font-semibold text-primary">
            {t('emptyTitle')}
          </h2>
          <p className="mt-2 text-text/65">{t('emptyText')}</p>
        </div>
      )}

      {totalPages > 1 ? (
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            {t('prevPage')}
          </Button>
          <span className="tabular-nums text-text/60">
            {t('counter', { current: safePage, total: totalPages })}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            {t('nextPage')}
          </Button>
        </div>
      ) : null}
    </>
  );
}
