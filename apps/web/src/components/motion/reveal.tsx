'use client';

/**
 * Why client: IntersectionObserver reveal needs the browser.
 * Zero-dependency replacement for a Motion `whileInView` wrapper:
 * the motion library's chunks alone (+MotionConfig) pushed initial JS
 * over the §9 170KB budget (measured 196KB; motion ≈35KB+) — this
 * keeps the final-plan §4 effect (once-only, ≤400ms, staggered via
 * `delay`) at ~zero cost. Reduced motion: motion-safe variant + the
 * global prefers-reduced-motion reset in globals.css.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface RevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
}

export function Reveal({ children, delay = 0, className }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -40px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn(
        'motion-safe:transition-[opacity,transform] motion-safe:duration-[350ms] motion-safe:ease-out',
        className,
      )}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'none' : 'translateY(16px)',
        transitionDelay: `${delay * 1000}ms`,
      }}
    >
      {children}
    </div>
  );
}
