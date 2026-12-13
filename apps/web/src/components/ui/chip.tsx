import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type ChipTone = 'accent' | 'muted' | 'success';

const toneClasses: Record<ChipTone, string> = {
  accent: 'border-accent/60 text-accent-ink',
  muted: 'border-sand text-text/60',
  success: 'border-success/40 text-success',
};

export function Chip({
  children,
  tone = 'muted',
  className,
}: {
  children: ReactNode;
  tone?: ChipTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex min-h-8 items-center rounded-full border px-3 py-1 text-sm font-medium',
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
