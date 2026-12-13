'use client';

/**
 * Why client: district switching recomputes adhan times in the browser
 * (final plan §6 — calculations run client-side).
 */
import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { FormField, fieldInputClass } from '@/components/ui/form-field';
import type { Locale } from '@/i18n/routing';
import { formatDate, formatHijriDate, formatTime } from '@/lib/format';
import { pickLocalized } from '@/lib/utils';
import {
  addDaysISO,
  calculateTimes,
  parseISODate,
  pickNextPrayer,
} from '../prayer';
import type { DistrictOption, PrayerSettings } from '../types';

interface PrayerTimesToolProps {
  districts: DistrictOption[];
  settings: PrayerSettings;
  locale: Locale;
  todayISO: string;
}

export function PrayerTimesTool({
  districts,
  settings,
  locale,
  todayISO,
}: PrayerTimesToolProps) {
  const t = useTranslations('prayer');
  const page = useTranslations('prayerPage');
  const [districtId, setDistrictId] = useState(districts[0]?.id ?? '');

  const district =
    districts.find((d) => d.id === districtId) ?? districts[0];

  const todayTimes = useMemo(
    () => (district ? calculateTimes(district, parseISODate(todayISO)) : []),
    [district, todayISO],
  );
  const nextPrayer = useMemo(
    () => pickNextPrayer(todayTimes, new Date()),
    [todayTimes],
  );

  const monthlyRows = useMemo(() => {
    if (!district) return [];
    return Array.from({ length: 30 }, (_, i) => {
      const dateISO = addDaysISO(todayISO, i);
      const date = parseISODate(dateISO);
      const hijriDate = new Date(
        date.getTime() + settings.hijriOffsetDays * 86_400_000,
      );
      return {
        dateISO,
        gregorian: formatDate(locale, date),
        hijri: formatHijriDate(locale, hijriDate),
        times: calculateTimes(district, date),
      };
    });
  }, [district, todayISO, locale, settings.hijriOffsetDays]);

  if (!district) return null;

  const fajrISO = todayTimes.find((x) => x.name === 'fajr')?.date;
  const maghribISO = todayTimes.find((x) => x.name === 'maghrib')?.date;

  return (
    <>
      <div className="max-w-xs">
        <FormField label={page('districtLabel')} htmlFor="prayer-district">
          <select
            id="prayer-district"
            value={districtId}
            onChange={(e) => setDistrictId(e.target.value)}
            className={fieldInputClass}
          >
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                {pickLocalized(d.name, locale)}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <ul className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {todayTimes.map((time) => {
          const isNext = time.name === nextPrayer;
          return (
            <li
              key={time.name}
              aria-current={isNext ? 'true' : undefined}
              className={
                isNext
                  ? 'rounded-2xl border border-marigold bg-marigold-soft px-3 py-3 text-center'
                  : 'rounded-2xl border border-sand bg-surface px-3 py-3 text-center'
              }
            >
              <p className="text-sm text-text/60">{t(`names.${time.name}`)}</p>
              <p className="mt-1 font-semibold tabular-nums text-primary">
                {formatTime(locale, time.date)}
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

      {fajrISO && maghribISO ? (
        <p className="mt-3 text-sm text-text/60">
          {t('sehri')}:{' '}
          <span className="tabular-nums text-text">
            {formatTime(locale, fajrISO)}
          </span>
          <span aria-hidden="true"> · </span>
          {t('iftar')}:{' '}
          <span className="tabular-nums text-text">
            {formatTime(locale, maghribISO)}
          </span>
        </p>
      ) : null}

      <h2 className="mt-10 font-display text-2xl font-semibold text-primary">
        {page('monthlyTitle')}
      </h2>
      <div className="mt-4 overflow-x-auto rounded-[20px] border border-sand bg-surface">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-sand text-text/60">
              <th scope="col" className="px-4 py-3 font-medium">{page('dateCol')}</th>
              <th scope="col" className="px-4 py-3 font-medium">{page('hijriCol')}</th>
              {todayTimes.map((time) => (
                <th key={time.name} scope="col" className="px-4 py-3 font-medium">
                  {t(`names.${time.name}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {monthlyRows.map((row) => (
              <tr
                key={row.dateISO}
                className={
                  row.dateISO === todayISO
                    ? 'bg-mint-soft/70 font-medium'
                    : 'border-b border-sand/60 last:border-b-0'
                }
              >
                <td className="px-4 py-2.5">{row.gregorian}</td>
                <td className="px-4 py-2.5 text-text/70">{row.hijri}</td>
                {row.times.map((time) => (
                  <td key={time.name} className="px-4 py-2.5 tabular-nums">
                    {formatTime(locale, time.date)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-sm text-text/55">
        {page('footnote')}{' '}
        <span>
          {pickLocalized(settings.methodLabel, locale)}
        </span>
      </p>
    </>
  );
}
