'use client';

import { Skeleton } from '@kiranamart/ui-web';
import { useEffect, useState } from 'react';
import { formatDate } from '@/lib/format';
import { useUrlState } from '../../shared/hooks/use-url-state';
import { useRequest } from '../api/use-request';
import { RequestAction } from './request-action';
import { RequestAnswer } from './request-answer';
import { RequestCardsGrid } from './request-cards-grid';
import { RequestHeader } from './request-header';
import { RequestProblem } from './request-problem';
import { RequestStatusBadge } from './request-status-badge';

/** /products/requests/[id]: what was sent and what became of it (CAT-W4.2). Read only. */
export function RequestDetails({ id, canManage }: { id: string; canManage: boolean }) {
  const url = useUrlState();
  const { data: request, error, refetch, isFetching } = useRequest(id);
  // Right after sending, once: a reload doesn't thank again.
  const [justSent] = useState(() => url.get('sent') === '1');
  const [tooLate, setTooLate] = useState(false);
  const marked = url.get('sent') !== '';
  useEffect(() => {
    if (marked) window.history.replaceState(null, '', window.location.pathname);
  }, [marked]);

  if (!request) {
    if (error) return <RequestProblem error={error} onRetry={() => void refetch()} />;
    return (
      <>
        <RequestHeader title='Request' crumb='Request' />
        <div role='status' aria-label='Loading the request' className='grid gap-4 md:grid-cols-2'>
          <Skeleton className='h-80 w-full' />
          <Skeleton className='h-48 w-full' />
        </div>
      </>
    );
  }
  const { status, number, name, sent_at, sent_by } = request;
  return (
    <>
      <RequestHeader title={name} crumb={number} />
      <div className='flex flex-col gap-4'>
        <p className='text-muted-foreground flex flex-wrap items-center gap-2 text-sm'>
          <RequestStatusBadge status={status} />
          {number} · sent {formatDate(sent_at)} by {sent_by}
        </p>
        <RequestAnswer
          request={request}
          justSent={justSent}
          tooLate={tooLate && status === 'waiting'}
          reloading={isFetching}
          onReload={() => void refetch()}
        />
        {canManage && !tooLate && (
          <RequestAction request={request} onTooLate={() => setTooLate(true)} />
        )}
        <RequestCardsGrid request={request} />
      </div>
    </>
  );
}
