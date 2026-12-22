import type { Metadata } from 'next';
import { ApplicationStatus } from '@/features/onboarding/components/application-status';

export const metadata: Metadata = { title: 'Your application' };

export default function ApplicationPage() {
  return <ApplicationStatus />;
}
