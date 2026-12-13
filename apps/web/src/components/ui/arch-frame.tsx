import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface ArchFrameProps {
  children: ReactNode;
  className?: string;
}

/**
 * Mihrab-arch image mask (final plan §2 signature shape):
 * full-width rounded top, softer bottom corners, clipped overflow.
 * Wrap covers/media in this instead of ad-hoc rounded rectangles.
 */
export function ArchFrame({ children, className }: ArchFrameProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-b-[20px] rounded-t-[999px] bg-sand',
        className,
      )}
    >
      {children}
    </div>
  );
}
