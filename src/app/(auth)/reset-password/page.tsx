import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/features/auth/components/reset-password-form';

export const metadata: Metadata = { title: 'Set a new password' };

/** Link from the forgot-password SMS/email (VENDOR_PASSWORD_RESET_URL), 30 min, single use. */
export default async function ResetPasswordPage({
  searchParams
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return <ResetPasswordForm token={token ?? ''} mode='reset' />;
}
