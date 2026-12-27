'use client';

import { Button } from '@kiranamart/ui-web';
import { useState } from 'react';
import { LoadFailed } from '@/components/load-failed';
import { FormAlert } from '@/features/auth/components/form-alert';
import { formatDayMonth } from '@/lib/format';
import { removeDraft } from '@/lib/forms/draft';
import { NoLocation } from '../../shared/components/no-location';
import { useUrlState } from '../../shared/hooks/use-url-state';
import { REQUESTS_PATH } from '../../shared/lib/paths';
import { useSendRequest } from '../api/use-send-request';
import { useFormData, type FormData } from '../hooks/use-form-data';
import { draftName, readRequestDraft } from '../lib/draft';
import { emptyValues } from '../lib/values';
import type { NewRequestBody } from '../../types';
import { RequestFormSkeleton } from './form-skeleton';
import { ProductCheck } from './product-check';
import { RequestForm } from './request-form';
import { RequestHeader } from './request-header';

/** /products/requests/new: first the check, then the form (CAT-W4.2). */
export function RequestCreate({
  userId,
  canAddLocation
}: {
  userId: string;
  canAddLocation: boolean;
}) {
  const { data, failed } = useFormData();
  return (
    <>
      <RequestHeader title='Request a new product' crumb='New request' />
      {failed ? (
        <LoadFailed what='the form' error={failed.error} onRetry={() => void failed.refetch()} />
      ) : !data ? (
        <RequestFormSkeleton />
      ) : !data.rules.dark && data.locations.length === 0 ? (
        <NoLocation canAddLocation={canAddLocation} />
      ) : (
        <CheckOrForm data={data} userId={userId} />
      )}
    </>
  );
}

/** The form opens with ?name= or ?barcode= from the check, or with what was typed last time. */
function CheckOrForm({ data, userId }: { data: FormData; userId: string }) {
  const url = useUrlState();
  const send = useSendRequest();
  const { rules, locations } = data;
  const [name, barcode] = [url.get('name'), url.get('barcode')];
  const empty = emptyValues(rules, {
    name,
    barcode,
    // Like in the add panel: where the vendor can sell already.
    location_ids:
      locations.length === 1
        ? [locations[0].id]
        : locations.filter(({ status }) => status !== 'setup').map(({ id }) => id)
  });
  const [draft, setDraft] = useState(() =>
    readRequestDraft(
      userId,
      empty,
      locations.map(({ id }) => id)
    )
  );
  if (!draft && !name && !barcode) return <ProductCheck url={url} />;
  return (
    <RequestForm
      // A new form after "Start over".
      key={draft ? 'draft' : 'new'}
      initial={draft?.values ?? empty}
      rules={rules}
      locations={locations}
      // Every photo of a new request is an upload.
      send={(body) => send.mutateAsync(body as NewRequestBody)}
      sendLabel='Send request'
      backTo={REQUESTS_PATH}
      draft={draftName(userId)}
    >
      {draft && (
        <FormAlert tone='info' className='flex flex-wrap items-center gap-x-3 gap-y-2'>
          <span>
            <strong>You started this on {formatDayMonth(draft.savedAt)}.</strong> It is not sent
            yet.
          </span>
          <Button
            type='button'
            variant='outline'
            size='sm'
            onClick={() => {
              removeDraft(draftName(userId));
              setDraft(null);
            }}
          >
            Start over
          </Button>
        </FormAlert>
      )}
    </RequestForm>
  );
}
