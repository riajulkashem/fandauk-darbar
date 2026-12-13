import type { Locale } from '@/i18n/routing';
import { DonationForm } from '@/features/donations/components/donation-form';
import type { DonationPurposeId } from '@/features/donations/types';
import { loc } from '@/lib/template';
import { withLocale } from '@/lib/utils';
import { SecHead } from '../primitives';

/** Donate section wrapper — template donateSec() head + form. */
export function DonateSection({
  locale,
  standalone = false,
  initialPurpose,
  initialAmount,
}: {
  locale: Locale;
  standalone?: boolean;
  initialPurpose?: DonationPurposeId;
  initialAmount?: number;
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
          sub={L({
            bn: '“যে ব্যক্তি সদকায়ে জারিয়া রেখে যায়, মৃত্যুর পরও তার আমলনামা খোলা থাকে।” আপনার দান সরাসরি ফাউন্ডেশনের নিরীক্ষিত হিসাবে যুক্ত হয়।',
            en: '“Whoever leaves a flowing charity keeps an open ledger beyond death.” Every gift enters the foundation’s audited accounts.',
          })}
        />
        <DonationForm
          initialPurpose={initialPurpose}
          initialAmount={initialAmount}
        />
      </div>
    </section>
  );
}
