'use client';

/**
 * Client-component twin of VerifyTag (ui/verify-tag.tsx, async server
 * component using getTranslations from next-intl/server). Client trees
 * such as the admin CMS workspace cannot render the server version —
 * it throws "`getTranslations` is not supported in Client Components"
 * and crashes the panel. Same look + data-verify marker.
 */
import { useTranslations } from 'next-intl';
import type { Locale } from '@/i18n/routing';

export function VerifyTagClient({ locale }: { locale: Locale }) {
  void locale; // text comes from the active locale via useTranslations
  const common = useTranslations('common');
  return (
    <span
      data-verify
      className="ml-2 inline-flex items-center rounded-full bg-marigold-soft px-2 py-0.5 align-middle text-xs font-medium text-accent-ink"
    >
      {common('verifyTag')}
    </span>
  );
}
