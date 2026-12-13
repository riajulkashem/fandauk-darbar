'use client';

/**
 * Why client: tab switching between activity categories and safar
 * (final plan §5.8). Data arrives serialized from the server page.
 */
import { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Chip } from '@/components/ui/chip';
import { ChipButton } from '@/components/ui/chip-button';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';
import type { Activity, SafarTrip } from '../types';

type TabKey = 'village' | 'darbar' | 'recurring' | 'safar';
const TABS: TabKey[] = ['village', 'darbar', 'recurring', 'safar'];

interface ActivityTabsProps {
  activities: Activity[];
  safars: SafarTrip[];
  locale: Locale;
}

export function ActivityTabs({ activities, safars, locale }: ActivityTabsProps) {
  const t = useTranslations('activitiesPage');
  const [tab, setTab] = useState<TabKey>('village');

  const upcomingSafars = safars.filter((s) => s.status === 'upcoming');
  const pastSafars = safars.filter((s) => s.status === 'past');

  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('tabs.safar')}>
        {TABS.map((key) => (
          <ChipButton
            key={key}
            selected={tab === key}
            onClick={() => setTab(key)}
          >
            {t(`tabs.${key}`)}
          </ChipButton>
        ))}
      </div>

      <div className="mt-8">
        {tab !== 'safar' ? (
          (() => {
            const items = activities.filter((a) => a.category === tab);
            return items.length > 0 ? (
              <ul className="divide-y divide-sand/70">
                {items.map((activity) => (
                  <li key={activity.id} className="py-5">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="font-display text-xl font-semibold text-primary">
                        {pickLocalized(activity.title, locale)}
                      </h3>
                      {activity.recurrenceLabel ? (
                        <Chip>{pickLocalized(activity.recurrenceLabel, locale)}</Chip>
                      ) : null}
                    </div>
                    <p className="mt-1 text-text/70">
                      {pickLocalized(activity.dateLabel, locale)}
                      <span aria-hidden="true"> · </span>
                      {pickLocalized(activity.venue, locale)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-text/65">{t('noActivities')}</p>
            );
          })()
        ) : (
          <>
            <ul className="grid gap-4 sm:grid-cols-2">
              {upcomingSafars.map((safar) => (
                <li
                  key={safar.id}
                  className="rounded-[20px] border border-sand bg-surface p-6"
                >
                  <h3 className="font-display text-2xl font-semibold text-primary">
                    <Link
                      href={withLocale(locale, `/activities/safar/${safar.slug}`)}
                      className="hover:underline hover:decoration-accent hover:underline-offset-4"
                    >
                      {pickLocalized(safar.destination, locale)}
                    </Link>
                  </h3>
                  <p className="mt-1 font-medium text-accent-ink">
                    {pickLocalized(safar.dateLabel, locale)}
                  </p>
                  <p className="mt-3 text-text/70">
                    {pickLocalized(safar.note, locale)}
                  </p>
                  <a
                    href="#safar-register"
                    className="mt-4 inline-flex min-h-11 items-center font-medium text-primary underline decoration-sand underline-offset-4 hover:decoration-accent"
                  >
                    {t('registerTitle')}
                  </a>
                </li>
              ))}
            </ul>

            {pastSafars.length > 0 ? (
              <div className="mt-10">
                <h3 className="font-display text-xl font-semibold text-primary">
                  {t('pastSafarTitle')}
                </h3>
                <ul className="mt-4 divide-y divide-sand/70 opacity-70">
                  {pastSafars.map((safar) => (
                    <li key={safar.id} className="py-4">
                      <span className="font-display text-lg font-semibold text-primary">
                        {pickLocalized(safar.destination, locale)}
                      </span>
                      <span className="text-text/60">
                        {' '}
                        · {pickLocalized(safar.dateLabel, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        )}
      </div>
    </>
  );
}
