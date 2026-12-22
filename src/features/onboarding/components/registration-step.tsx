'use client';

import { useState, type ComponentType } from 'react';
import { useOwnApplication } from '../api/use-own-application';
import type { StepId } from '../config/steps';
import { APPLICATION_PATH, resumePath } from '../lib/paths';
import { canOpenStep } from '../lib/progress';
import type { OwnApplication } from '../types';
import { BankStep } from './bank-step';
import { BusinessStep } from './business-step';
import { DocumentsStep } from './documents-step';
import { GoTo } from './go-to';
import { LoadingFrame } from './loading-frame';
import { LoadProblem } from './load-problem';
import { OwnerStep } from './owner-step';
import { ReviewStep } from './review-step';

const STEP_PAGES: Record<StepId, ComponentType<{ application: OwnApplication }>> = {
  business: BusinessStep,
  owner: OwnerStep,
  documents: DocumentsStep,
  bank: BankStep,
  review: ReviewStep
};

/** /register/[step]: loads the saved draft and opens the step, or the page where it goes on. */
export function RegistrationStep({ step }: { step: StepId }) {
  const query = useOwnApplication();
  if (query.data) return <OpenStep step={step} application={query.data} />;
  if (query.isError) {
    return <LoadProblem error={query.error} onRetry={() => void query.refetch()} />;
  }
  return <LoadingFrame />;
}

function OpenStep({ step, application }: { step: StepId; application: OwnApplication }) {
  // Decided once: a reload in the background must not take the page away while somebody types.
  const [allowed] = useState(() => canOpenStep(application, step));
  if (application.status !== 'draft') return <GoTo path={APPLICATION_PATH} />;
  if (!allowed) return <GoTo path={resumePath(application)} />;
  const Page = STEP_PAGES[step];
  return <Page application={application} />;
}
