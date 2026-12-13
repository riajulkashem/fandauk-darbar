'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';

/** Share-via-copy-link button (notice detail, final plan §5.10). */
export function ShareButton() {
  const t = useTranslations('noticesPage');
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ url });
        return;
      } catch {
        // User dismissed the sheet — fall through to copy.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable — nothing sensible to do; leave label as-is.
    }
  }

  return (
    <Button variant="outline" size="sm" onClick={handleShare}>
      {copied ? t('copied') : t('share')}
    </Button>
  );
}
