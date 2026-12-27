'use client';

import { LoadFailed } from '@/components/load-failed';
import { useRequestList } from '../../requests/api/use-request-list';
import { RequestCards } from '../../requests/components/request-cards';
import { RequestTable } from '../../requests/components/request-table';
import { ListSkeleton } from '../../shared/components/list-skeleton';
import { NothingHere } from '../../shared/components/nothing-here';

/** Tab "Waiting for approval": requests are no listings yet and belong to no location. */
export function WaitingRequests() {
  const { data, error, refetch } = useRequestList({ status: 'waiting', per_page: 50 });
  if (!data) {
    return error ? (
      <LoadFailed what='your requests' error={error} onRetry={() => void refetch()} />
    ) : (
      <ListSkeleton label='Loading your requests' />
    );
  }
  if (data.data.length === 0) {
    return <NothingHere title='Nothing is waiting'>Every request has an answer.</NothingHere>;
  }
  return (
    <>
      <div className='hidden rounded-xl border md:block'>
        <RequestTable requests={data.data} />
      </div>
      <div className='md:hidden'>
        <RequestCards requests={data.data} />
      </div>
      <p className='text-muted-foreground text-sm'>
        These are not in the catalog yet. After approval they move to To finish, at the locations
        you picked in the request.
      </p>
    </>
  );
}
