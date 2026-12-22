import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { RegistrationStep } from '@/features/onboarding/components/registration-step';
import { isStepId } from '@/features/onboarding/config/steps';

export const metadata: Metadata = { title: 'Register your shop' };

type Params = Promise<{ step: string }>;

export default async function RegisterStepPage({ params }: { params: Params }) {
  const { step } = await params;
  if (!isStepId(step)) notFound();
  return <RegistrationStep key={step} step={step} />;
}
