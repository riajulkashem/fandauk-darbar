import { ArchFrame } from '@/components/ui/arch-frame';
import { GeometricPattern } from '@/components/ui/geometric-pattern';
import { cn } from '@/lib/utils';
import type { MediaKind, MediaTone } from '../types';

/** Tone → gradient/text classes. Static map so Tailwind never purges them. */
export const mediaToneClasses: Record<MediaTone, string> = {
  emerald: 'from-emerald to-night text-champagne/25',
  deep: 'from-night to-surface text-champagne/25',
  sand: 'from-sand to-bg text-accent/25',
  accent: 'from-accent to-marigold text-night/30',
  paper: 'from-surface to-sand text-accent/20',
};

interface MediaTileProps {
  kind: MediaKind;
  tone: MediaTone;
  label: string;
  durationLabel?: string;
  consentLabel?: string;
  className?: string;
}

/**
 * Pattern placeholder tile for a photo/video (real media replaces the
 * pattern in the data layer later). Presentational only — safe in both
 * Server and Client Components.
 */
export function MediaTile({
  kind,
  tone,
  label,
  durationLabel,
  consentLabel,
  className,
}: MediaTileProps) {
  return (
    <ArchFrame
      className={cn(
        'aspect-[4/3] w-full bg-gradient-to-br',
        mediaToneClasses[tone],
        className,
      )}
    >
      <div className="absolute inset-0">
        <GeometricPattern />
      </div>

      {consentLabel ? (
        <span className="absolute left-3 top-3 rounded-full bg-bg/90 px-2.5 py-1 text-xs font-medium text-accent-ink">
          {consentLabel}
        </span>
      ) : null}

      {kind === 'video' ? (
        <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-night/85 px-2.5 py-1 text-xs font-medium text-champagne">
          <svg viewBox="0 0 12 12" aria-hidden="true" className="h-3 w-3 fill-current">
            <path d="M3 1.8v8.4L10 6z" />
          </svg>
          {durationLabel}
        </span>
      ) : null}

      <span className="absolute bottom-3 left-3 max-w-[85%] rounded-full bg-bg/90 px-3 py-1 text-xs font-medium text-text">
        {label}
      </span>
    </ArchFrame>
  );
}
