import { FormAlert } from '@/features/auth/components/form-alert';
import type { OwnLocation } from '../types';
import { LocationCards } from './location-cards';
import { LocationTable } from './location-table';
import { LocationsMap } from './locations-map';
import { ViewToggle, type LocationsView } from './view-toggle';

export function LocationList({
  locations,
  canManage,
  view,
  readyId
}: {
  locations: OwnLocation[];
  canManage: boolean;
  view: LocationsView;
  readyId: string | null;
}) {
  // The backend gives no status when the stock is in our dark stores.
  const ownDelivery = locations.some(({ status }) => status !== null);
  const open = locations.filter(({ status }) => status === 'open').length;
  const ready = locations.find(({ id, status }) => id === readyId && status === 'closed');
  const rows = { locations, ownDelivery, canManage };
  return (
    <>
      {ready && (
        <FormAlert tone='success'>
          <strong>{ready.name} is ready.</strong> Switch it on when you want to take orders there.
        </FormAlert>
      )}
      {ownDelivery ? (
        <div className='flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <p className='text-muted-foreground text-sm'>
            {open} of {locations.length} taking orders
          </p>
          <ViewToggle current={view} />
        </div>
      ) : (
        <p className='text-muted-foreground max-w-2xl text-sm'>
          Your stock is in our dark stores and we deliver from there, so there are no opening hours
          or delivery areas to set here.
        </p>
      )}
      {ownDelivery && view === 'map' ? (
        <LocationsMap locations={locations} canManage={canManage} />
      ) : (
        <>
          <div className='hidden rounded-xl border md:block'>
            <LocationTable {...rows} />
          </div>
          <div className='md:hidden'>
            <LocationCards {...rows} />
          </div>
        </>
      )}
    </>
  );
}
