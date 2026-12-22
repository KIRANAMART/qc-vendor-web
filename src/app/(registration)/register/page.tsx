import type { Metadata } from 'next';
import { RegisterStart } from '@/features/onboarding/components/register-start';
import { safeRegistrationNext } from '@/features/onboarding/lib/paths';

export const metadata: Metadata = { title: 'Sell on KiranaMart' };

type Search = Promise<{ next?: string; reason?: string }>;

export default async function RegisterPage({ searchParams }: { searchParams: Search }) {
  const { next, reason } = await searchParams;
  return (
    <RegisterStart
      next={safeRegistrationNext(next)}
      reason={reason === 'ended' || reason === 'saved' ? reason : null}
    />
  );
}
