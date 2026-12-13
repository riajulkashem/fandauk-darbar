import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Variant = 'accent' | 'primary' | 'outline' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

const variantClasses: Record<Variant, string> = {
  /* Template .btn-gold: champagne→gold gradient, dark ink. */
  accent:
    'bg-gradient-to-br from-champagne to-accent text-night shadow-[0_6px_22px_rgba(212,175,55,0.32)] hover:brightness-105 focus-visible:outline-accent',
  primary:
    'bg-emerald text-white hover:bg-primary hover:text-night focus-visible:outline-primary',
  /* Template .btn-line: gold hairline, champagne text. */
  outline:
    'border border-accent/60 text-accent-ink hover:border-accent hover:bg-accent/10 focus-visible:outline-accent',
  ghost: 'text-accent-ink hover:bg-accent/10 focus-visible:outline-accent',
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
 * The one button/link-action component (DRY). The template gold gradient
 * is reserved for the single most valuable action; everything else quiet.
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
