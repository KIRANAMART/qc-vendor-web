'use client';

import { Button } from '@kiranamart/ui-web';
import { FormAlert } from '@/features/auth/components/form-alert';
import { ApiError } from '@/lib/api/api-error';
import { useExit } from '../hooks/use-exit';
import { PageHeading } from './page-heading';
import { RegistrationFrame } from './registration-frame';

/** The application can't be loaded (network or 5xx). */
export function LoadProblem({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { exit, exiting } = useExit();
  const id = error instanceof ApiError ? error.requestId : undefined;
  return (
    <RegistrationFrame
      header={
        <Button variant='outline' size='lg' disabled={exiting} onClick={() => void exit()}>
          Exit
        </Button>
      }
    >
      <PageHeading title='Your application' />
      <FormAlert>
        Couldn&apos;t load your application.{id ? ` Request id ${id}.` : ''} Nothing is lost.
      </FormAlert>
      <Button variant='outline' size='lg' className='h-11 self-start px-5' onClick={onRetry}>
        Try again
      </Button>
    </RegistrationFrame>
  );
}
