'use client';

/**
 * Home-only ambient layers (#aurora, #grain, lazy Three.js WebglBg).
 * Never mounted on /donate, /account, /login, or /admin.
 * Defers WebGL until after first paint and skips it completely under
 * prefers-reduced-motion or low-end devices.
 */
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

const WebglBg = dynamic(
  () => import('./webgl-bg').then((m) => ({ default: m.WebglBg })),
  { ssr: false },
);

function shouldEnableWebgl(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) {
    return false;
  }
  if (
    typeof nav.hardwareConcurrency === 'number' &&
    nav.hardwareConcurrency <= 4
  ) {
    return false;
  }
  return true;
}

export function HomeAmbience() {
  const [mountWebgl, setMountWebgl] = useState(false);

  useEffect(() => {
    if (!shouldEnableWebgl()) return;
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setMountWebgl(true), {
        timeout: 1500,
      });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => setMountWebgl(true), 250);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      <div id="aurora" aria-hidden="true">
        <div className="a1" />
        <div className="a2" />
        <div className="a3" />
      </div>
      {mountWebgl ? <WebglBg /> : null}
      <div id="grain" aria-hidden="true" />
    </>
  );
}
