import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import { statusText } from '../lib/status';
import type { OwnLocation } from '../types';
import { LocationActions } from './location-actions';
import { LocationLink } from './location-link';
import { LocationStatusBadge } from './location-status-badge';
import { OrdersControl } from './orders-control';

export interface LocationRowsProps {
  locations: OwnLocation[];
  /** False with stock in our dark stores: nothing to switch, no area. */
  ownDelivery: boolean;
  canManage: boolean;
}

/** The list from 768 px up. */
export function LocationTable({ locations, ownDelivery, canManage }: LocationRowsProps) {
  return (
    <Table aria-label='Locations'>
      <TableHeader>
        <TableRow>
          <TableHead>Location</TableHead>
          {ownDelivery ? (
            <>
              <TableHead>Status</TableHead>
              <TableHead>Delivery area</TableHead>
              <TableHead>Taking orders</TableHead>
            </>
          ) : (
            <TableHead>Stock and delivery</TableHead>
          )}
          {canManage && (
            <TableHead>
              <span className='sr-only'>Actions</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {locations.map((location) => (
          <TableRow key={location.id}>
            <TableHead scope='row' className='h-auto py-3 whitespace-normal'>
              <LocationLink location={location} canManage={canManage} />
              <span className='text-muted-foreground block text-xs font-normal'>
                {location.building_street}, {location.pincode}
              </span>
            </TableHead>
            {ownDelivery && location.status ? (
              <>
                <TableCell className='whitespace-normal'>
                  <LocationStatusBadge status={location.status} />
                  <span className='text-muted-foreground mt-1 block text-xs'>
                    {statusText(location)}
                  </span>
                </TableCell>
                <TableCell>
                  {location.radius_km === null ? (
                    'Not set'
                  ) : (
                    <>
                      {location.radius_km} km
                      <span className='text-muted-foreground block text-xs'>
                        in {location.delivery_minutes} min
                      </span>
                    </>
                  )}
                </TableCell>
                <TableCell>
                  <OrdersControl location={location} canManage={canManage} />
                </TableCell>
              </>
            ) : (
              <TableCell>From our dark stores</TableCell>
            )}
            {canManage && (
              <TableCell className='text-right'>
                <LocationActions location={location} />
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
