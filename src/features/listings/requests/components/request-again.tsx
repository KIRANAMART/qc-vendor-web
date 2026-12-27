'use client';

import { buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { LoadFailed } from '@/components/load-failed';
import { FormAlert } from '@/features/auth/components/form-alert';
import { formatDayMonth } from '@/lib/format';
import { useSnapshot } from '@/lib/forms/use-snapshot';
import { NothingHere } from '../../shared/components/nothing-here';
import { requestPath } from '../../shared/lib/paths';
import { useRequest } from '../api/use-request';
import { useSendRequestAgain } from '../api/use-send-request-again';
import { useFormData } from '../hooks/use-form-data';
import { REJECT_REASON_LABELS } from '../lib/labels';
import { valuesOf } from '../lib/values';
import { RequestFormSkeleton } from './form-skeleton';
import { RequestForm } from './request-form';
import { RequestHeader } from './request-header';
import { RequestProblem } from './request-problem';

/** /products/requests/[id]/again: the same form with the old answers. It makes a new request. */
export function RequestAgain({ id }: { id: string }) {
  const query = useRequest(id);
  const { snapshot: request } = useSnapshot(query);
  const { data, failed } = useFormData();
  const send = useSendRequestAgain(id);

  if (!request && query.error) {
    return <RequestProblem error={query.error} onRetry={() => void query.refetch()} />;
  }
  const header = (
    <RequestHeader title='Send it again' crumb='Send again' number={request?.number} />
  );
  if (!request || !data) {
    return (
      <>
        {header}
        {failed ? (
          <LoadFailed what='the form' error={failed.error} onRetry={() => void failed.refetch()} />
        ) : (
          <RequestFormSkeleton />
        )}
      </>
    );
  }
  const { number, reject_reason, decided_at, message, next } = request;
  if (!request.can_send_again) {
    return (
      <>
        {header}
        <NothingHere
          title={next ? 'You sent it again already' : "This request can't be sent again"}
          action={
            <Link
              href={requestPath(next?.number ?? number)}
              className={cn(buttonVariants({ size: 'lg' }))}
            >
              Open {next?.number ?? number}
            </Link>
          }
        >
          {next
            ? `The new request is ${next.number}.`
            : 'The page of the request says where it stands.'}
        </NothingHere>
      </>
    );
  }
  return (
    <>
      {header}
      <RequestForm
        initial={valuesOf(
          request,
          data.locations.map((location) => location.id)
        )}
        rules={data.rules}
        locations={data.locations}
        send={send.mutateAsync}
        sendLabel='Send again'
        backTo={requestPath(number)}
      >
        {reject_reason && decided_at && (
          <FormAlert tone='warning'>
            <strong>Why we said no on {formatDayMonth(decided_at)}:</strong>{' '}
            {REJECT_REASON_LABELS[reject_reason]}. {message && `"${message}"`}
            {reject_reason === 'photos_not_usable' && (
              <> Remove the photo we could not use below, and add a new one.</>
            )}
          </FormAlert>
        )}
      </RequestForm>
    </>
  );
}
