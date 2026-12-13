import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Variant = 'accent' | 'primary' | 'outline' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

const variantClasses: Record<Variant, string> = {
  accent:
    'bg-accent text-night hover:bg-marigold focus-visible:outline-accent-ink',
  primary:
    'bg-primary text-white hover:bg-night focus-visible:outline-primary',
  outline:
    'border border-primary/30 text-primary hover:border-primary hover:bg-primary/5 focus-visible:outline-primary',
  ghost: 'text-primary hover:bg-primary/5 focus-visible:outline-primary',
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
  target?: '_blank' | '_self';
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
  target,
}: ButtonProps) {
  const classes = cn(
    'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-[color,background-color,border-color,transform] active:scale-[0.97]',
    'focus-visible:outline-2 focus-visible:outline-offset-2',
    variantClasses[variant],
    sizeClasses[size],
    disabled && 'pointer-events-none opacity-50',
    className,
  );

  if (href) {
    return (
      <Link
        href={href}
        className={classes}
        aria-disabled={disabled}
        target={target}
        rel={target === '_blank' ? 'noreferrer' : undefined}
      >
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
