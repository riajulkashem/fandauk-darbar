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
          ? 'border-primary bg-primary text-white'
          : 'border-sand bg-surface text-text/70 hover:border-primary/40',
      )}
    >
      {children}
    </button>
  );
}
