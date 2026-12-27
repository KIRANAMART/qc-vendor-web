'use client';

import { buttonVariants } from '@kiranamart/ui-web';
import Link from 'next/link';
import { LoadFailed } from '@/components/load-failed';
import { ApiError } from '@/lib/api/api-error';
import { NothingHere } from '../../shared/components/nothing-here';
import { REQUESTS_PATH } from '../../shared/lib/paths';
import { RequestHeader } from './request-header';

/** Unknown number or another shop's request (both 404), or it could not be loaded. */
export function RequestProblem({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const notFound = error instanceof ApiError && error.status === 404;
  return (
    <>
      <RequestHeader title='Request' crumb='Request' />
      {notFound ? (
        <NothingHere
          title='Request not found'
          action={
            <Link href={REQUESTS_PATH} className={buttonVariants({ size: 'lg' })}>
              Back to my requests
            </Link>
          }
        >
          The link is wrong, or the request belongs to another shop.
        </NothingHere>
      ) : (
        <LoadFailed what='this request' error={error} onRetry={onRetry} />
      )}
    </>
  );
}
