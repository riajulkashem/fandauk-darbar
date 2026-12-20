import Link from 'next/link';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';

export function PaginationControls({
  page,
  totalCount,
  pageSize = 20,
  basePath,
  locale,
}: {
  page: number;
  totalCount: number;
  pageSize?: number;
  basePath: string;
  locale: Locale;
}) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  if (totalPages <= 1) return null;

  const prev = Math.max(1, page - 1);
  const next = Math.min(totalPages, page + 1);
  const href = (p: number) => `${withLocale(locale, basePath)}?page=${p}`;

  return (
    <nav
      aria-label={locale === 'bn' ? 'পৃষ্ঠা নেভিগেশন' : 'Pagination'}
      className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--adm-line)] pt-3 text-[13px]"
    >
      <span className="muted tabular-nums">
        {locale === 'bn'
          ? `পৃষ্ঠা ${page} / ${totalPages} (মোট ${totalCount})`
          : `Page ${page} of ${totalPages} (${totalCount} total)`}
      </span>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link href={href(prev)} className="btn-line !px-3 !py-1.5 !text-[12px]">
            {locale === 'bn' ? 'পূর্ববর্তী' : 'Previous'}
          </Link>
        ) : (
          <span className="btn-line pointer-events-none !px-3 !py-1.5 !text-[12px] opacity-40">
            {locale === 'bn' ? 'পূর্ববর্তী' : 'Previous'}
          </span>
        )}
        {page < totalPages ? (
          <Link href={href(next)} className="btn-line !px-3 !py-1.5 !text-[12px]">
            {locale === 'bn' ? 'পরবর্তী' : 'Next'}
          </Link>
        ) : (
          <span className="btn-line pointer-events-none !px-3 !py-1.5 !text-[12px] opacity-40">
            {locale === 'bn' ? 'পরবর্তী' : 'Next'}
          </span>
        )}
      </div>
    </nav>
  );
}
