import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface ChipButtonProps {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}

/** Toggle chip used by every filter row (calendar, gallery, notices, tabs). */
export function ChipButton({ selected, onClick, children }: ChipButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium',
        selected
          ? 'border-accent bg-accent text-night shadow-[0_4px_16px_rgba(212,175,55,0.3)]'
          : 'border-sand bg-surface text-text/70 hover:border-accent/60 hover:text-accent-ink',
      )}
    >
      {children}
    </button>
  );
}
