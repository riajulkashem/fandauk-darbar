import type { Locale } from '@/i18n/routing';
import { DonationForm } from '@/features/donations/components/donation-form';
import type {
  DonationPurposeId,
  DonateSectionContent,
} from '@/features/donations/types';
import { loc } from '@/lib/template';
import { withLocale } from '@/lib/utils';
import { SecHead } from '../primitives';

/** Donate section wrapper — CMS heading + the donation form. Raised
 *  figures on fund cards come from public-totals, never the doc. */
export function DonateSection({
  locale,
  standalone = false,
  initialPurpose,
  initialAmount,
  initialProjectCode,
  initialTripCode,
  section,
  raisedByFund,
}: {
  locale: Locale;
  standalone?: boolean;
  initialPurpose?: DonationPurposeId;
  initialAmount?: number;
  initialProjectCode?: string;
  initialTripCode?: string;
  /** CMS donate-section document (backend `donate_section` setting). */
  section: DonateSectionContent;
  /** Real raised figures (public-totals balances) keyed by fund code. */
  raisedByFund?: Record<string, number>;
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
          title={L(section.heading)}
        />
        <DonationForm
          initialPurpose={initialPurpose}
          initialAmount={initialAmount}
          initialProjectCode={initialProjectCode}
          initialTripCode={initialTripCode}
          funds={section.funds}
          methods={section.methods}
          raisedByFund={raisedByFund}
        />
      </div>
    </section>
  );
}
