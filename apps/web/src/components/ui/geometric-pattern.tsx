import { cn } from '@/lib/utils';

/**
 * Eight-fold Islamic geometric star tile (two overlapping squares + centre).
 * Decorative SVG used as the hero pattern poster (M1) and later as the
 * static fallback behind the Three.js dome. Colour via `currentColor`;
 * always aria-hidden.
 */
export function GeometricPattern({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={cn('h-full w-full', className)}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern
          id="darbar-star"
          width="96"
          height="96"
          patternUnits="userSpaceOnUse"
        >
          <g fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="28" y="28" width="40" height="40" />
            <rect
              x="28"
              y="28"
              width="40"
              height="40"
              transform="rotate(45 48 48)"
            />
            <circle cx="48" cy="48" r="7" />
            <circle cx="0" cy="0" r="14" />
            <circle cx="96" cy="0" r="14" />
            <circle cx="0" cy="96" r="14" />
            <circle cx="96" cy="96" r="14" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#darbar-star)" />
    </svg>
  );
}
