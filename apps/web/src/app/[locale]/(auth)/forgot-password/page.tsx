import type { Metadata } from 'next';
import { ForgotPasswordForm } from '@/features/donor-area/components/password-reset-forms';

/** Forgot password — never indexed. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto max-w-md px-4 pt-12 pb-20 sm:px-6">
      <ForgotPasswordForm />
    </div>
  );
}
