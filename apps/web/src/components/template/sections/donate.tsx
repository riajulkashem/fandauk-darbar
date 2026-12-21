import type { Locale } from '@/i18n/routing';
import { DonationForm } from '@/features/donations/components/donation-form';
import type { DonationPurposeId } from '@/features/donations/types';
import { loc } from '@/lib/template';
import { withLocale } from '@/lib/utils';
import { SecHead } from '../primitives';
import { API_ENABLED } from '@/lib/api';

/** Donate section wrapper — template donateSec() head + form. */
export function DonateSection({
  locale,
  standalone = false,
  initialPurpose,
  initialAmount,
  initialProjectCode,
  initialTripCode,
}: {
  locale: Locale;
  standalone?: boolean;
  initialPurpose?: DonationPurposeId;
  initialAmount?: number;
  initialProjectCode?: string;
  initialTripCode?: string;
}) {
  const L = (v: { bn: string; en: string }) => loc(v, locale);
  return (
    <section
      id="sec-donate"
      className="sec-pad"
      style={{
        background:
          'linear-gradient(180deg,transparent,rgba(31,107,74,.05),transparent)',
      }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SecHead
          n={4}
          locale={locale}
          fullPageHref={standalone ? undefined : withLocale(locale, '/donate')}
          title={L({
            bn: 'দান করুন — সদকায়ে জারিয়া',
            en: 'Donate — Sadaqah Jariyah',
          })}
        />
        <DonationForm
          initialPurpose={initialPurpose}
          initialAmount={initialAmount}
          initialProjectCode={initialProjectCode}
          initialTripCode={initialTripCode}
          showProgress={!API_ENABLED}
        />
      </div>
    </section>
  );
}
