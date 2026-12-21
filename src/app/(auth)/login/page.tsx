import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/features/auth/components/login-form';
import { noticeFor } from '@/features/auth/components/login-notice';
import { safeNextPath } from '@/lib/auth/config';
import { landingPath } from '@/lib/auth/permissions';
import { getCurrentVendorUser } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Sign in' };

type Search = Promise<{ next?: string; reason?: string; reset?: string }>;

export default async function LoginPage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const next = params.next ? safeNextPath(params.next) : null;
  // Already signed in (valid token): straight on to the portal.
  const user = await getCurrentVendorUser();
  if (user) redirect(next ?? landingPath(user));
  return <LoginForm next={next} notice={noticeFor(params)} />;
}
