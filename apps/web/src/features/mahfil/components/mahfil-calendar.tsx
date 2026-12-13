'use client';

/**
 * Why client: view toggle, filters, and reading locally-stored requested
 * slots (sample-state flip after booking) all need browser interaction.
 */
import { useState, useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { PatternDivider } from '@/components/ui/pattern-divider';
import { FormField, fieldInputClass } from '@/components/ui/form-field';
import type { Locale } from '@/i18n/routing';
import { dateParts, formatMonthYear } from '@/lib/format';
import { cn, pickLocalized, withLocale } from '@/lib/utils';
import type { Mahfil, MahfilStatus, MahfilType } from '../types';
import { MahfilTicket } from './mahfil-ticket';

const TYPES: MahfilType[] = ['annual', 'monthly', 'weekly', 'other'];
const REQUESTED_SLOTS_KEY = 'darbar-requested-slots';

// Cached snapshot for useSyncExternalStore: re-parses only when the stored
// value changes, keeping the returned Set referentially stable.
let cachedRaw: string | null | undefined;
let cachedSlots = new Set<string>();
function subscribedSlotsSnapshot(): Set<string> {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(REQUESTED_SLOTS_KEY);
  } catch {
    raw = null;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cachedSlots = new Set(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      cachedSlots = new Set();
    }
  }
  return cachedSlots;
}
const emptySlots = new Set<string>();
function subscribeSlots(onChange: () => void): () => void {
  window.addEventListener('storage', onChange);
  return () => window.removeEventListener('storage', onChange);
}

interface MahfilCalendarProps {
  mahfils: Mahfil[];
  locale: Locale;
}

export function MahfilCalendar({ mahfils, locale }: MahfilCalendarProps) {
  const t = useTranslations('mahfilPage');
  const common = useTranslations('common');
  const [view, setView] = useState<'list' | 'month'>('list');
  const [year, setYear] = useState('all');
  const [type, setType] = useState('all');
  const [district, setDistrict] = useState('all');
  // Sample-state flip: slots booked via the booking form (this device).
  const requestedSlots = useSyncExternalStore(
    subscribeSlots,
    subscribedSlotsSnapshot,
    () => emptySlots,
  );

  const years = [...new Set(mahfils.map((m) => m.dateISO.slice(0, 4)))].sort();
  const districts = [
    ...new Map(mahfils.map((m) => [m.districtId, m.districtLabel])).entries(),
  ];

  const filtered = mahfils.filter(
    (m) =>
      (year === 'all' || m.dateISO.startsWith(year)) &&
      (type === 'all' || m.type === type) &&
      (district === 'all' || m.districtId === district),
  );

  const effectiveStatus = (m: Mahfil): MahfilStatus =>
    m.slotId && requestedSlots.has(m.slotId) && m.status === 'open'
      ? 'requested'
      : m.status;

  const renderTicket = (mahfil: Mahfil) => {
    const status = effectiveStatus(mahfil);
    const parts = dateParts(locale, new Date(`${mahfil.dateISO}T12:00:00+06:00`));
    return (
      <MahfilTicket
        key={mahfil.id}
        title={pickLocalized(mahfil.title, locale)}
        weekdayLabel={parts.weekday}
        dayLabel={parts.day}
        monthLabel={parts.month}
        venue={pickLocalized(mahfil.venue, locale)}
        timeLabel={mahfil.timeLabel}
        districtLabel={pickLocalized(mahfil.districtLabel, locale)}
        status={status}
        statusLabel={t(`status.${status}`)}
        bookLabel={t('bookSlot')}
        bookHref={
          mahfil.slotId
            ? withLocale(locale, `/mahfil/book?slot=${mahfil.slotId}`)
            : undefined
        }
        verifyLabel={mahfil.verify ? common('verifyTag') : undefined}
      />
    );
  };

  const toggleClass = (selected: boolean) =>
    cn(
      'inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium',
      selected
        ? 'border-primary bg-primary text-white'
        : 'border-sand bg-surface text-text/70 hover:border-primary/40',
    );

  // Month view grouping by YYYY-MM, preserving date order.
  const months = new Map<string, Mahfil[]>();
  if (view === 'month') {
    for (const mahfil of filtered) {
      const key = mahfil.dateISO.slice(0, 7);
      months.set(key, [...(months.get(key) ?? []), mahfil]);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('listView')}>
          <button
            type="button"
            aria-pressed={view === 'list'}
            onClick={() => setView('list')}
            className={toggleClass(view === 'list')}
          >
            {t('listView')}
          </button>
          <button
            type="button"
            aria-pressed={view === 'month'}
            onClick={() => setView('month')}
            className={toggleClass(view === 'month')}
          >
            {t('monthView')}
          </button>
        </div>

        <div className="flex flex-wrap gap-3">
          <FormField label={t('yearLabel')} htmlFor="mahfil-year">
            <select
              id="mahfil-year"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className={cn(fieldInputClass, 'w-auto min-w-32')}
            >
              <option value="all">{t('allYears')}</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label={t('typeLabel')} htmlFor="mahfil-type">
            <select
              id="mahfil-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              className={cn(fieldInputClass, 'w-auto min-w-36')}
            >
              <option value="all">{t('allTypes')}</option>
              {TYPES.map((typeValue) => (
                <option key={typeValue} value={typeValue}>
                  {t(`types.${typeValue}`)}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label={t('districtLabel')} htmlFor="mahfil-district">
            <select
              id="mahfil-district"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className={cn(fieldInputClass, 'w-auto min-w-36')}
            >
              <option value="all">{t('allDistricts')}</option>
              {districts.map(([id, label]) => (
                <option key={id} value={id}>
                  {pickLocalized(label, locale)}
                </option>
              ))}
            </select>
          </FormField>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mx-auto max-w-2xl py-14 text-center">
          <PatternDivider className="mx-auto max-w-xs" />
          <p className="mt-6 font-display text-2xl font-semibold text-primary">
            {t('emptyTitle')}
          </p>
        </div>
      ) : view === 'list' ? (
        <ul className="mt-8 space-y-4">
          {filtered.map((mahfil) => (
            <li key={mahfil.id}>{renderTicket(mahfil)}</li>
          ))}
        </ul>
      ) : (
        <div className="mt-8 space-y-12">
          {[...months.entries()].map(([monthKey, items]) => (
            <section key={monthKey} aria-label={formatMonthYear(locale, new Date(`${monthKey}-15T12:00:00+06:00`))}>
              <h2 className="font-display text-2xl font-semibold text-primary">
                {formatMonthYear(locale, new Date(`${monthKey}-15T12:00:00+06:00`))}
              </h2>
              <ul className="mt-4 space-y-4">
                {items.map((mahfil) => (
                  <li key={mahfil.id}>{renderTicket(mahfil)}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
