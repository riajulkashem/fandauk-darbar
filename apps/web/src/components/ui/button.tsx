import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Variant = 'brass' | 'primary' | 'outline' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

const variantClasses: Record<Variant, string> = {
  brass:
    'bg-brass text-white hover:bg-brass-dark focus-visible:outline-brass',
  primary:
    'bg-forest text-white hover:bg-forest-deep focus-visible:outline-forest',
  outline:
    'border border-forest/30 text-forest hover:border-forest hover:bg-forest/5 focus-visible:outline-forest',
  ghost: 'text-forest hover:bg-forest/5 focus-visible:outline-forest',
};

const sizeClasses: Record<Size, string> = {
  sm: 'min-h-11 px-4 py-2 text-sm',
  md: 'min-h-11 px-6 py-2.5 text-base',
  lg: 'min-h-12 px-8 py-3 text-lg',
};

interface ButtonProps {
  children: ReactNode;
  /** When set, renders a Next Link (locale-prefixed by the caller). */
  href?: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
  onClick?: () => void;
}

/**
 * The one button/link-action component (DRY). Brass is reserved for the
 * single most valuable action on a screen; everything else stays quiet.
 */
export function Button({
  children,
  href,
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  disabled,
  onClick,
}: ButtonProps) {
  const classes = cn(
    'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors',
    'focus-visible:outline-2 focus-visible:outline-offset-2',
    variantClasses[variant],
    sizeClasses[size],
    disabled && 'pointer-events-none opacity-50',
    className,
  );

  if (href) {
    return (
      <Link href={href} className={classes} aria-disabled={disabled}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
