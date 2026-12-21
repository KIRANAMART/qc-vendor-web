import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/features/auth/components/reset-password-form';

export const metadata: Metadata = { title: 'Set your password' };

/** Invite link sent when the owner adds staff (VENDOR_INVITE_URL), 48 h, single use. */
export default async function SetPasswordPage({
  searchParams
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return <ResetPasswordForm token={token ?? ''} mode='invite' />;
}
