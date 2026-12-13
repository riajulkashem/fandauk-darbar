import { formatMonthYear, formatMoney } from '@/lib/format';
import type { Locale } from '@/i18n/routing';
import type { MonthlyFlow } from '../repository';

/**
 * Monthly income-vs-expense bars (server-rendered CSS only — admin stays
 * calm, no chart library/animation). Heights scale to the largest value.
 */
export function MonthlyFlowChart({
  locale,
  series,
  incomeLabel,
  expenseLabel,
}: {
  locale: Locale;
  series: MonthlyFlow[];
  incomeLabel: string;
  expenseLabel: string;
}) {
  if (series.length === 0) return null;
  const max = Math.max(1, ...series.flatMap((s) => [s.income, s.expense]));
  const pct = (v: number) => Math.max(3, Math.round((v / max) * 100));

  return (
    <div>
      <div className="mb-4 flex items-center gap-4 text-[12px] font-semibold">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#12805c]" aria-hidden="true" />
          {incomeLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#d97706]" aria-hidden="true" />
          {expenseLabel}
        </span>
      </div>
      <div className="flex h-40 items-end gap-6 border-b border-[var(--adm-line)] px-2 sm:gap-10">
        {series.map((s) => (
          <div key={s.month} className="flex flex-1 flex-col items-center gap-2">
            <div className="flex h-32 items-end gap-1.5">
              <div
                className="w-6 rounded-t-md bg-[#12805c] sm:w-8"
                style={{ height: `${pct(s.income)}%` }}
                title={`${incomeLabel}: ৳ ${formatMoney(locale, s.income)}`}
              />
              <div
                className="w-6 rounded-t-md bg-[#d97706] sm:w-8"
                style={{ height: `${pct(s.expense)}%` }}
                title={`${expenseLabel}: ৳ ${formatMoney(locale, s.expense)}`}
              />
            </div>
            <span className="text-[12px] font-semibold whitespace-nowrap" style={{ color: 'var(--adm-mute)' }}>
              {formatMonthYear(locale, new Date(`${s.month}-15T00:00:00+06:00`))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
