import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/features/donor-area/components/password-reset-forms';

/** Reset password (uid+token from the emailed link) — never indexed. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({
  searchParams,
}: PageProps<'/[locale]/reset-password'>) {
  const { uid, token } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 pt-12 pb-20 sm:px-6">
      <ResetPasswordForm
        uid={typeof uid === 'string' ? uid : null}
        token={typeof token === 'string' ? token : null}
      />
    </div>
  );
}
