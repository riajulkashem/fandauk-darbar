'use client';

import { useCallback, useEffect, useState } from 'react';

/** Template theme (data-theme on <html>, persisted as fds-theme). */
export function useTheme() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    const read = () =>
      setTheme(
        document.documentElement.getAttribute('data-theme') === 'light'
          ? 'light'
          : 'dark',
      );
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  const toggle = useCallback(() => {
    const next =
      document.documentElement.getAttribute('data-theme') === 'light'
        ? 'dark'
        : 'light';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('fds-theme', next);
    } catch {
      // storage unavailable — theme still applies for this view
    }
    setTheme(next);
  }, []);

  return { theme, toggle };
}
