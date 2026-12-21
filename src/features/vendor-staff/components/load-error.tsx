'use client';

import { Button, buttonVariants } from '@kiranamart/ui-web';
import Link from 'next/link';
import { FormAlert } from '@/features/auth/components/form-alert';
import { ApiError } from '@/lib/api/api-error';
import { STAFF_PATH } from '../lib/paths';

/** Load error with the request id + Retry (IAM-W6.2/W6.3). 404 = "not found", no Retry. */
export function LoadError({
  what,
  error,
  onRetry,
  backToList = false
}: {
  what: string;
  error: unknown;
  onRetry: () => void;
  backToList?: boolean;
}) {
  const notFound = error instanceof ApiError && error.status === 404;
  const requestId = error instanceof ApiError ? error.requestId : undefined;
  return (
    <div className='flex max-w-2xl flex-col gap-3'>
      <FormAlert>
        {notFound ? 'Staff member not found.' : `Couldn't load ${what}.`}
        {!notFound && requestId ? ` Request id ${requestId}.` : null}
      </FormAlert>
      <div className='flex gap-2'>
        {!notFound && (
          <Button variant='outline' onClick={onRetry}>
            Retry
          </Button>
        )}
        {backToList && (
          <Link href={STAFF_PATH} className={buttonVariants({ variant: 'ghost' })}>
            Back to list
          </Link>
        )}
      </div>
    </div>
  );
}
