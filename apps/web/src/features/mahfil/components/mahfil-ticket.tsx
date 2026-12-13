import { BadgeCheck, CalendarPlus, Check, Clock, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { MahfilStatus } from '../types';

const statusStyles: Record<
  MahfilStatus,
  { badge: string; Icon: typeof Clock }
> = {
  open: {
    badge: 'border-dotted border-accent bg-marigold-soft text-accent-ink',
    Icon: CalendarPlus,
  },
  requested: {
    badge: 'border-marigold bg-marigold-soft text-accent-ink',
    Icon: Clock,
  },
  booked: {
    badge: 'border-primary bg-primary text-white',
    Icon: BadgeCheck,
  },
  completed: {
    badge: 'border-sand text-muted',
    Icon: Check,
  },
};

interface MahfilTicketProps {
  title: string;
  weekdayLabel: string;
  dayLabel: string;
  monthLabel: string;
  venue: string;
  timeLabel: string;
  districtLabel: string;
  status: MahfilStatus;
  statusLabel: string;
  bookLabel?: string;
  bookHref?: string;
  verifyLabel?: string;
}

/**
 * Ticket-style mahfil row (final plan §5.4): date block + details +
 * sticker badge (icon + text, never colour alone). Presentational —
 * all strings resolved by the caller, safe in Server/Client trees.
 */
export function MahfilTicket({
  title,
  weekdayLabel,
  dayLabel,
  monthLabel,
  venue,
  timeLabel,
  districtLabel,
  status,
  statusLabel,
  bookLabel,
  bookHref,
  verifyLabel,
}: MahfilTicketProps) {
  const { badge, Icon } = statusStyles[status];
  const past = status === 'completed';

  return (
    <article
      className={cn(
        'flex flex-wrap gap-4 rounded-[20px] border border-sand bg-surface p-4 transition-transform hover:-translate-y-0.5 sm:p-5',
        past && 'opacity-60',
      )}
    >
      <div className="w-16 shrink-0 border-r border-sand pr-4 text-center sm:w-20">
        <p className="text-sm text-muted">{weekdayLabel}</p>
        <p className="font-display text-3xl font-bold tabular-nums text-primary">
          {dayLabel}
        </p>
        <p className="text-sm text-muted">{monthLabel}</p>
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="font-display text-xl font-semibold text-primary">
          {title}
          {verifyLabel ? (
            <span
              data-verify
              className="ml-2 inline-flex items-center rounded-full bg-marigold-soft px-2 py-0.5 align-middle text-xs font-medium text-accent-ink"
            >
              {verifyLabel}
            </span>
          ) : null}
        </h3>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-text/70">
          <span className="inline-flex items-center gap-1.5">
            <MapPin aria-hidden="true" className="h-4 w-4 text-accent-ink" />
            {venue}
          </span>
          <span className="tabular-nums">{timeLabel}</span>
          <span>{districtLabel}</span>
        </p>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-3">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold',
            badge,
          )}
        >
          <Icon aria-hidden="true" className="h-4 w-4" />
          {statusLabel}
        </span>
        {status === 'open' && bookHref && bookLabel ? (
          <Button href={bookHref} variant="primary" size="sm">
            {bookLabel}
          </Button>
        ) : null}
      </div>
    </article>
  );
}
