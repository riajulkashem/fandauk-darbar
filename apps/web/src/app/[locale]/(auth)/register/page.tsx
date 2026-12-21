import type { Metadata } from 'next';
import { RegisterForm } from '@/features/donor-area/components/register-form';
import { ShamsaSvg } from '@/components/template/art';
import { Corners } from '@/components/template/primitives';
import { dispCls, loc } from '@/lib/template';
import type { Locale } from '@/i18n/routing';

/** Registration is account entry — never indexed. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function RegisterPage({
  params,
}: PageProps<'/[locale]/register'>) {
  const locale = (await params).locale as Locale;
  const L = (v: { bn: string; en: string }) => loc(v, locale);

  return (
    <div className="mx-auto max-w-4xl px-4 pt-12 pb-20 sm:px-6">
      <div className="glass relative grid overflow-hidden rounded-3xl md:grid-cols-2">
        <Corners />
        <div
          className="relative hidden flex-col justify-between overflow-hidden p-8 sm:p-10 md:flex"
          style={{
            background:
              'linear-gradient(160deg,var(--emerald-deep),var(--secondary))',
          }}
        >
          <div className="pointer-events-none absolute -right-12 -bottom-12 opacity-25">
            <ShamsaSvg size={260} />
          </div>
          <div>
            <div className="gold-text font-ar text-xl" dir="rtl">
              إِنَّمَا الْمُؤْمِنُونَ إِخْوَةٌ
            </div>
            <h2 className={`${dispCls(locale)} mt-4 text-2xl leading-snug font-bold`}>
              {L({ bn: 'খাদেম অ্যাকাউন্ট', en: 'Khadim Account' })}
            </h2>
            <p className="muted mt-3 text-[13px] leading-relaxed">
              {L({
                bn: 'দানের ইতিহাস ও রসিদ',
                en: 'Donation history and receipts',
              })}
            </p>
          </div>
        </div>
        <div className="p-8 sm:p-10">
          <RegisterForm />
        </div>
      </div>
    </div>
  );
}
