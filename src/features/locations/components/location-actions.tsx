'use client';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@kiranamart/ui-web';
import { MoreHorizontal } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { LOCATIONS_MAP_PATH, locationEditPath } from '../lib/paths';
import type { OwnLocation } from '../types';
import { RemoveDialog } from './remove-dialog';

/** Row menu of the owner: Edit, View on map, Remove. */
export function LocationActions({ location }: { location: OwnLocation }) {
  const router = useRouter();
  const [removing, setRemoving] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant='outline' size='icon-lg' aria-label={`Actions for ${location.name}`} />
          }
        >
          <MoreHorizontal aria-hidden='true' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuItem onClick={() => router.push(locationEditPath(location.id))}>
            Edit
          </DropdownMenuItem>
          {location.radius_km !== null && location.status !== null && (
            <DropdownMenuItem onClick={() => router.push(LOCATIONS_MAP_PATH)}>
              View on map
            </DropdownMenuItem>
          )}
          <DropdownMenuItem variant='destructive' onClick={() => setRemoving(true)}>
            Remove
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <RemoveDialog location={location} open={removing} onOpenChange={setRemoving} />
    </>
  );
}
