import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import type { PrayerDay } from '@/features/islamic-tools/types';
import { cn, pickLocalized, withLocale } from '@/lib/utils';

/**
 * Today's prayers at a glance — shared by Home (M1) and the tools hub/page.
 * Server component; countdown ticking arrives with the M4 client widget.
 */
export async function PrayerStrip({
  data,
  locale,
}: {
  data: PrayerDay;
  locale: Locale;
}) {
  const t = await getTranslations({ locale, namespace: 'prayer' });

  return (
    <section
      aria-label={t('title')}
      className="rounded-3xl border border-sand bg-white/80 p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="font-display text-xl font-semibold text-primary">
          {t('title')}
          <span className="ml-2 text-base font-normal text-text/60">
            {pickLocalized(data.district, locale)}
          </span>
        </h2>
        <p className="text-sm text-text/60">
          {pickLocalized(data.gregorianLabel, locale)}
          <span aria-hidden="true"> · </span>
          {pickLocalized(data.hijriLabel, locale)}
        </p>
      </div>

      <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {data.times.map((time) => {
          const isNext = time.name === data.nextPrayer;
          return (
            <li
              key={time.name}
              aria-current={isNext ? 'true' : undefined}
              className={cn(
                'rounded-2xl border px-3 py-3 text-center',
                isNext
                  ? 'border-accent bg-accent/10'
                  : 'border-sand bg-bg',
              )}
            >
              <p className="text-sm text-text/60">{t(`names.${time.name}`)}</p>
              <p className="mt-1 font-semibold tabular-nums text-primary">
                {time.timeLabel}
              </p>
              {isNext ? (
                <p className="mt-1 text-xs font-medium text-accent-ink">
                  {t('nextPrayer')}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>

      <p className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-text/60">
        <span>
          {t('sehri')}:{' '}
          <span className="tabular-nums text-text">
            {data.times.find((x) => x.name === 'fajr')?.timeLabel}
          </span>
          <span aria-hidden="true"> · </span>
          {t('iftar')}:{' '}
          <span className="tabular-nums text-text">
            {data.times.find((x) => x.name === 'maghrib')?.timeLabel}
          </span>
        </span>
        <Link
          href={withLocale(locale, '/tools/prayer-times')}
          className="font-medium text-primary underline decoration-sand underline-offset-4 hover:decoration-accent"
        >
          {t('seeAllTimes')}
        </Link>
      </p>
    </section>
  );
}
