import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type ChipTone = 'brass' | 'muted' | 'success';

const toneClasses: Record<ChipTone, string> = {
  brass: 'border-brass/60 text-brass-dark',
  muted: 'border-sand text-ink/60',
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
