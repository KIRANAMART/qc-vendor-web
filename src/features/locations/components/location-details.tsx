'use client';

import { buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { DetailList } from '@/components/detail-list';
import { TitledCard } from '@/components/titled-card';
import { formatPhone } from '@/lib/format';
import { useLocation } from '../api/use-location';
import { locationEditPath } from '../lib/paths';
import { statusText } from '../lib/status';
import { dayText, WEEKDAYS } from '../lib/week';
import { AreaCard } from './area-card';
import { ClosedDaysList } from './closed-days-list';
import { DarkStoreNote } from './dark-store-note';
import { FormSkeleton } from './form-skeleton';
import { LocationPageHeader } from './location-page-header';
import { LocationProblem } from './location-problem';
import { LocationStatusBadge } from './location-status-badge';

/** /locations/[id]: everything about a location to read, for managers. */
export function LocationDetails({ id, canManage }: { id: string; canManage: boolean }) {
  const { data: location, error, refetch } = useLocation(id);
  if (!location) {
    return error ? (
      <LocationProblem error={error} onRetry={() => void refetch()} />
    ) : (
      <FormSkeleton />
    );
  }
  const { status, hours } = location;
  return (
    <>
      <LocationPageHeader
        title={location.name}
        actions={
          canManage && (
            <Link
              href={locationEditPath(id)}
              className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
            >
              Edit
            </Link>
          )
        }
      />
      {status && (
        <p className='flex flex-wrap items-center gap-2 text-sm'>
          <LocationStatusBadge status={status} />
          {statusText(location)}
        </p>
      )}
      <div className='grid items-start gap-4 lg:grid-cols-2'>
        <TitledCard title='Shop address'>
          <DetailList
            rows={[
              ['Address', location.building_street],
              ['Area', location.area],
              ['Pincode', location.pincode],
              ['Landmark', location.landmark],
              ['Contact', location.contact_name],
              ['Mobile', formatPhone(location.contact_phone)]
            ]}
          />
        </TitledCard>
        <AreaCard location={location} />
        {status ? (
          <>
            <TitledCard title='Opening hours'>
              {hours ? (
                <DetailList
                  rows={WEEKDAYS.map((weekday, i) => [
                    weekday,
                    dayText(hours.find((day) => day.weekday === i + 1))
                  ])}
                />
              ) : (
                <p className='text-muted-foreground'>Not set</p>
              )}
            </TitledCard>
            <TitledCard title='Closed days'>
              <ClosedDaysList closures={location.closures} />
            </TitledCard>
          </>
        ) : (
          <DarkStoreNote />
        )}
      </div>
    </>
  );
}
