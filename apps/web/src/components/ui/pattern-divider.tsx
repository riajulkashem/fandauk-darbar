import { cn } from '@/lib/utils';

/** Small star-and-rule divider between major sections (one pattern, reused). */
export function PatternDivider({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('flex items-center gap-3 text-accent', className)}
    >
      <span className="h-px flex-1 bg-sand sm:max-w-24 sm:flex-none sm:basis-24" />
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.4">
        <rect x="5.5" y="5.5" width="13" height="13" />
        <rect x="5.5" y="5.5" width="13" height="13" transform="rotate(45 12 12)" />
        <circle cx="12" cy="12" r="2.2" />
      </svg>
      <span className="h-px flex-1 bg-sand sm:max-w-24 sm:flex-none sm:basis-24" />
    </div>
  );
}
