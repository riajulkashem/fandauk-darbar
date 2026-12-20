'use client';

import { useLocale } from 'next-intl';

export default function AdminError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const locale = useLocale();
  const bn = locale !== 'en';
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center rounded-xl border border-[var(--adm-line)] bg-white p-10 text-center">
      <h1 className="text-lg font-bold text-[var(--adm-ink)]">
        {bn ? 'অ্যাডমিন তথ্য লোড করা যায়নি' : 'Could not load admin data'}
      </h1>
      <p className="mt-2 text-sm" style={{ color: 'var(--adm-mute)' }}>
        {bn
          ? 'API সার্ভারের সাথে সংযোগে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
          : 'A request to the API failed. Please try again.'}
      </p>
      <button type="button" onClick={reset} className="btn-gold mt-5 !px-5 !py-2 text-sm">
        {bn ? 'আবার চেষ্টা করুন' : 'Try again'}
      </button>
    </div>
  );
}
