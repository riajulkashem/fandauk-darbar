import { GeometricPattern } from '@/components/ui/geometric-pattern';
import { cn } from '@/lib/utils';
import type { MediaKind, MediaTone } from '../types';

/** Tone → gradient/text classes. Static map so Tailwind never purges them. */
export const mediaToneClasses: Record<MediaTone, string> = {
  emerald: 'from-forest to-forest-deep text-paper/25',
  deep: 'from-forest-deep to-ink text-paper/25',
  sand: 'from-sand to-paper text-forest/20',
  brass: 'from-brass to-brass-dark text-white/30',
  paper: 'from-white to-sand text-forest/15',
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
    <div
      className={cn(
        'relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-gradient-to-br',
        mediaToneClasses[tone],
        className,
      )}
    >
      <div className="absolute inset-0">
        <GeometricPattern />
      </div>

      {consentLabel ? (
        <span className="absolute left-3 top-3 rounded-full bg-paper/90 px-2.5 py-1 text-xs font-medium text-brass-dark">
          {consentLabel}
        </span>
      ) : null}

      {kind === 'video' ? (
        <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-ink/70 px-2.5 py-1 text-xs font-medium text-white">
          <svg viewBox="0 0 12 12" aria-hidden="true" className="h-3 w-3 fill-current">
            <path d="M3 1.8v8.4L10 6z" />
          </svg>
          {durationLabel}
        </span>
      ) : null}

      <span className="absolute bottom-3 left-3 max-w-[85%] rounded-full bg-paper/90 px-3 py-1 text-xs font-medium text-ink">
        {label}
      </span>
    </div>
  );
}
