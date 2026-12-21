'use client';

import { useLocale } from 'next-intl';

export default function PublicError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const locale = useLocale();
  const bn = locale !== 'en';
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center px-6 py-20 text-center">
      <h1 className="text-xl font-bold">
        {bn ? 'তথ্য লোড করা যায়নি' : 'Could not load data'}
      </h1>
      <p className="muted mt-3 text-sm leading-relaxed">
        {bn
          ? 'দুঃখিত, সার্ভারের সাথে সংযোগে সমস্যা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।'
          : 'Sorry, we could not reach the server. Please try again in a moment.'}
      </p>
      <button type="button" onClick={reset} className="btn-gold mt-6 !px-5 !py-2.5 text-sm">
        {bn ? 'আবার চেষ্টা করুন' : 'Try again'}
      </button>
    </div>
  );
}
