'use client';

import type { ComponentType } from 'react';
import { useOwnApplication } from '../api/use-own-application';
import { resumePath } from '../lib/paths';
import type { ApplicationStatus as Status, OwnApplication } from '../types';
import { ApprovedStatus } from './approved-status';
import { ChangesStatus } from './changes-status';
import { GoTo } from './go-to';
import { LoadingFrame } from './loading-frame';
import { LoadProblem } from './load-problem';
import { RejectedStatus } from './rejected-status';
import { SubmittedStatus } from './submitted-status';

const STATUS_PAGES: Record<
  Exclude<Status, 'draft'>,
  ComponentType<{ application: OwnApplication }>
> = {
  submitted: SubmittedStatus,
  changes_requested: ChangesStatus,
  approved: ApprovedStatus,
  rejected: RejectedStatus
};

/** /application: one page per status (VND-W3.2). An unfinished one goes back to its step. */
export function ApplicationStatus() {
  const query = useOwnApplication();
  if (query.data) {
    if (query.data.status === 'draft') return <GoTo path={resumePath(query.data)} />;
    const Page = STATUS_PAGES[query.data.status];
    return <Page application={query.data} />;
  }
  if (query.isError) {
    return <LoadProblem error={query.error} onRetry={() => void query.refetch()} />;
  }
  return <LoadingFrame />;
}
