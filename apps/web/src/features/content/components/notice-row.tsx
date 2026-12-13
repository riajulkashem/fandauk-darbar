import type { Locale } from '@/i18n/routing';
import { pickLocalized } from '@/lib/utils';
import type { Notice } from '../types';

/** One announcement row — reused on Home (M1) and the notices page (M2). */
export function NoticeRow({
  notice,
  locale,
}: {
  notice: Notice;
  locale: Locale;
}) {
  return (
    <article
      className={
        notice.pinned
          ? 'border-l-4 border-brass py-4 pl-4'
          : 'border-l-4 border-sand py-4 pl-4'
      }
    >
      <p className="text-sm text-ink/50">
        {pickLocalized(notice.dateLabel, locale)}
      </p>
      <h3 className="mt-1 font-display text-lg font-semibold text-forest">
        {pickLocalized(notice.title, locale)}
      </h3>
      <p className="mt-1 max-w-3xl text-ink/70">
        {pickLocalized(notice.body, locale)}
      </p>
    </article>
  );
}
