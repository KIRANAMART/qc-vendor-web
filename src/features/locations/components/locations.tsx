'use client';

import { buttonVariants } from '@kiranamart/ui-web';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { LoadFailed } from '@/components/load-failed';
import { PageHeader } from '@/components/page-header';
import { useLocationList } from '../api/use-location-list';
import { NEW_LOCATION_PATH } from '../lib/paths';
import { EmptyLocations } from './empty-locations';
import { LocationList } from './location-list';
import { LocationsSkeleton } from './locations-skeleton';

/** /locations (VND-W4.2). ?view=map shows the areas, ?ready=<id> the location that was just set up. */
export function Locations({ canManage }: { canManage: boolean }) {
  const params = useSearchParams();
  const { data, error, refetch } = useLocationList();
  const count = data?.data.length ?? 0;
  const full = data !== undefined && count >= data.meta.limit;
  return (
    <>
      <PageHeader
        title='Locations'
        actions={
          canManage && count > 0 && !full ? (
            <Link
              href={NEW_LOCATION_PATH}
              className={buttonVariants({ size: 'lg', className: 'w-full sm:w-auto' })}
            >
              <Plus aria-hidden='true' />
              Add location
            </Link>
          ) : null
        }
      />
      {canManage && full && (
        <p className='text-muted-foreground text-sm'>
          You have {count} locations, the most a vendor can have.
        </p>
      )}
      {!data && error && (
        <LoadFailed what='your locations' error={error} onRetry={() => void refetch()} />
      )}
      {!data && !error && <LocationsSkeleton />}
      {data && count === 0 && <EmptyLocations canManage={canManage} />}
      {data && count > 0 && (
        <LocationList
          locations={data.data}
          canManage={canManage}
          view={params.get('view') === 'map' ? 'map' : 'list'}
          readyId={params.get('ready')}
        />
      )}
    </>
  );
}
