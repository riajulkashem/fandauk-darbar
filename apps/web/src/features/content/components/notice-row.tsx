import Link from 'next/link';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';
import { RichText } from '@/components/ui/rich-text';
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
          ? 'border-l-4 border-accent py-4 pl-4'
          : 'border-l-4 border-sand py-4 pl-4'
      }
    >
      {notice.coverImageUrl ? (
        <Link href={withLocale(locale, `/notices/${notice.slug}`)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- API-hosted media asset */}
          <img
            src={notice.coverImageUrl}
            alt=""
            loading="lazy"
            className="mb-3 aspect-[16/9] w-full max-w-md rounded-2xl object-cover"
          />
        </Link>
      ) : null}
      <p className="text-sm text-text/50">
        {pickLocalized(notice.dateLabel, locale)}
      </p>
      <h3 className="mt-1 font-display text-lg font-semibold text-primary">
        <Link
          href={withLocale(locale, `/notices/${notice.slug}`)}
          className="hover:underline hover:decoration-accent hover:underline-offset-4"
        >
          {pickLocalized(notice.title, locale)}
        </Link>
      </h3>
      <RichText html={pickLocalized(notice.body, locale)} className="mt-1 max-w-3xl text-text/70 [&_p]:mb-2" />
    </article>
  );
}
