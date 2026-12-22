'use client';

import { Button } from '@kiranamart/ui-web';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { FormAlert } from '@/features/auth/components/form-alert';
import { onboardingKeys } from '../api/keys';
import { useStartNewApplication } from '../api/use-start-new-application';
import { REJECT_REASONS } from '../config/labels';
import { failureText } from '@/lib/api/failure-text';
import { isOutdated } from '../lib/errors';
import { formatDateTime } from '@/lib/format';
import type { OwnApplication } from '../types';
import { StatusFrame } from './status-frame';
import { StatusHeading } from './status-heading';

/** The reason (never the internal note) and a way to apply again. */
export function RejectedStatus({ application }: { application: OwnApplication }) {
  const queryClient = useQueryClient();
  const start = useStartNewApplication();
  const [failure, setFailure] = useState<string | null>(null);
  const { number, reject_reason, decided_at } = application;

  async function startNew() {
    setFailure(null);
    try {
      // The answer is a draft, so the page moves on to its first open step.
      await start.mutateAsync();
    } catch (error) {
      if (isOutdated(error)) {
        return queryClient.invalidateQueries({ queryKey: onboardingKeys.application });
      }
      setFailure(failureText('start a new application', error));
    }
  }

  return (
    <StatusFrame application={application}>
      <StatusHeading application={application} title="We can't approve this application">
        This decision is final for {number}.
      </StatusHeading>
      <FormAlert>
        <strong>Reason: {REJECT_REASONS[reject_reason ?? 'other']}.</strong>
        {decided_at && ` Decided ${formatDateTime(decided_at)}.`}
      </FormAlert>
      <p className='text-sm'>
        You can apply again with correct documents. Your details are copied, but the files must be
        uploaded again.
      </p>
      {failure && <FormAlert>{failure}</FormAlert>}
      <Button
        size='lg'
        className='h-11 px-5 md:self-start'
        loading={start.isPending}
        onClick={() => void startNew()}
      >
        Start a new application
      </Button>
    </StatusFrame>
  );
}
