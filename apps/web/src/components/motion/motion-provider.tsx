'use client';

/**
 * Why client: MotionConfig is a client boundary; reducedMotion="user"
 * makes every Motion animation honour prefers-reduced-motion globally
 * (final plan §4). One provider in the root layout.
 */
import type { ReactNode } from 'react';
import { MotionConfig } from 'motion/react';

export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
