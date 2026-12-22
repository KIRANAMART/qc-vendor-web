import { statusText } from '../lib/status';
import { LocationActions } from './location-actions';
import { LocationLink } from './location-link';
import { LocationStatusBadge } from './location-status-badge';
import type { LocationRowsProps } from './location-table';
import { OrdersControl } from './orders-control';

const SWITCH_TEXT = { open: 'Taking orders', closed: 'Not taking orders', setup: '' };

/** The list on phones: the switch is at the bottom, near the thumb. */
export function LocationCards({ locations, ownDelivery, canManage }: LocationRowsProps) {
  return (
    <ul aria-label='Locations' className='flex flex-col gap-3'>
      {locations.map((location) => {
        const { status } = location;
        return (
          <li key={location.id} className='flex flex-col gap-1.5 rounded-xl border p-3 text-sm'>
            <div className='flex items-center justify-between gap-2 text-base'>
              <LocationLink location={location} canManage={canManage} />
              {status && <LocationStatusBadge status={status} />}
            </div>
            <span className='text-muted-foreground'>
              {location.building_street}, {location.pincode}
            </span>
            {ownDelivery && (
              <span>
                {statusText(location)}
                {location.radius_km !== null && (
                  <>
                    <br />
                    Delivers {location.radius_km} km around, in {location.delivery_minutes} min
                  </>
                )}
              </span>
            )}
            {(status !== null || canManage) && (
              <div className='flex min-h-11 items-center justify-between gap-2 border-t pt-2'>
                <span className='flex items-center gap-3'>
                  {status && (
                    <>
                      <OrdersControl location={location} canManage={canManage} />
                      <span aria-hidden='true'>{SWITCH_TEXT[status]}</span>
                    </>
                  )}
                </span>
                {canManage && <LocationActions location={location} />}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
