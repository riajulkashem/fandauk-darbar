import Link from 'next/link';
import { cn } from '@/lib/utils';

interface SectionHeadingProps {
  title: string;
  description?: string;
  /** Optional "see all" link, already locale-prefixed by the caller. */
  href?: string;
  hrefLabel?: string;
  className?: string;
}

/** Shared section title block — one pattern for every page section (DRY). */
export function SectionHeading({
  title,
  description,
  href,
  hrefLabel,
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-end justify-between gap-x-6 gap-y-2',
        className,
      )}
    >
      <div className="max-w-2xl">
        <h2 className="font-display text-2xl font-semibold text-primary sm:text-3xl">
          {title}
        </h2>
        {description ? (
          <p className="mt-2 text-text/70">{description}</p>
        ) : null}
      </div>
      {href && hrefLabel ? (
        <Link
          href={href}
          className="text-base font-medium text-primary underline decoration-sand underline-offset-4 hover:decoration-accent"
        >
          {hrefLabel}
        </Link>
      ) : null}
    </div>
  );
}
