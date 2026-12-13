import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { Chip } from '@/components/ui/chip';
import { Button } from '@/components/ui/button';
import { pickLocalized, withLocale } from '@/lib/utils';
import type { Mahfil } from '../types';

/** Featured mahfil block (home) — reused by the calendar page in M3. */
export async function MahfilCard({
  mahfil,
  locale,
}: {
  mahfil: Mahfil;
  locale: Locale;
}) {
  const t = await getTranslations({ locale, namespace: 'home' });

  return (
    <article className="rounded-3xl border border-sand bg-white/80 p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-semibold text-primary">
            {pickLocalized(mahfil.title, locale)}
          </h3>
          <p className="mt-2 text-text/70">
            {pickLocalized(mahfil.dateLabel, locale)}
            <span aria-hidden="true"> · </span>
            {mahfil.timeLabel}
          </p>
          <p className="text-text/70">{pickLocalized(mahfil.venue, locale)}</p>
        </div>
        {mahfil.hasOpenSlot ? (
          <Chip tone="accent">{t('openSlot')}</Chip>
        ) : null}
      </div>
      {mahfil.hasOpenSlot ? (
        <div className="mt-6">
          <Button href={withLocale(locale, '/mahfil')} variant="outline">
            {t('bookingRequest')}
          </Button>
        </div>
      ) : null}
    </article>
  );
}
