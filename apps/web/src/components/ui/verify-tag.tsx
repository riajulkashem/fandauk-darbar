import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';

/**
 * Visible "[যাচাই প্রয়োজন]" marker for unverified facts (final plan §0/§7).
 * The `data-verify` attribute lets a build-time grep list every unverified
 * fact in the shipped UI. Server component (plain-text pages only).
 */
export async function VerifyTag({ locale }: { locale: Locale }) {
  const common = await getTranslations({ locale, namespace: 'common' });
  return (
    <span
      data-verify
      className="ml-2 inline-flex items-center rounded-full bg-marigold-soft px-2 py-0.5 align-middle text-xs font-medium text-accent-ink"
    >
      {common('verifyTag')}
    </span>
  );
}
