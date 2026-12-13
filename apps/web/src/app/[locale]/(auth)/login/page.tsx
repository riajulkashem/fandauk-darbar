import Image from 'next/image';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { LoginForm } from '@/features/donor-area/components/login-form';
import type { Locale } from '@/i18n/routing';

/** Login is private entry — never indexed (final plan §5.14/§9). */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** Donor login (final plan §5.14/D1): mobile + one-time code (mock). */
export default async function LoginPage({
  params,
}: PageProps<'/[locale]/login'>) {
  const locale = (await params).locale as Locale;
  const auth = await getTranslations({ locale, namespace: 'auth' });

  return (
    <main className="shell flex min-h-[70vh] items-center justify-center py-14">
      <div className="w-full max-w-md rounded-[20px] border border-sand bg-surface p-6 sm:p-8">
        <Image
          src="/logo-mark.png"
          alt=""
          width={512}
          height={215}
          className="mx-auto h-20 w-auto"
          priority
        />
        <h1 className="mt-4 text-center font-display text-3xl font-bold text-primary">
          {auth('title')}
        </h1>
        <p className="mt-2 text-center text-text/65">{auth('donorLogin')}</p>
        <div className="mt-6">
          <LoginForm />
        </div>
        <p className="mt-6 text-center text-sm text-text/45">
          {auth('structureNote')}
        </p>
      </div>
    </main>
  );
}
