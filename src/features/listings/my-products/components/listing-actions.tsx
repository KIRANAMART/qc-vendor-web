'use client';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@kiranamart/ui-web';
import { MoreHorizontal } from 'lucide-react';
import { useState } from 'react';
import type { OwnLocation } from '@/features/locations/types';
import { listingName } from '../../shared/lib/names';
import type { Listing } from '../../types';
import { CopyDialog } from './copy-dialog';
import { RemoveDialog } from './remove-dialog';

/** Row menu. Change price (KAN-83) and Change stock (KAN-84) join it with their own tickets. */
export function ListingActions({
  listing,
  locations,
  onSelect
}: {
  listing: Listing;
  locations: OwnLocation[];
  /** Phones: starts ticking several products. */
  onSelect?: () => void;
}) {
  const [open, setOpen] = useState<'copy' | 'remove' | null>(null);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant='outline'
              size='icon-lg'
              aria-label={`Actions for ${listingName(listing)}`}
            />
          }
        >
          <MoreHorizontal aria-hidden='true' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className='min-w-48'>
          {onSelect && <DropdownMenuItem onClick={onSelect}>Select</DropdownMenuItem>}
          {locations.length > 1 && (
            <DropdownMenuItem onClick={() => setOpen('copy')}>
              Copy to other locations
            </DropdownMenuItem>
          )}
          <DropdownMenuItem variant='destructive' onClick={() => setOpen('remove')}>
            Remove
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {open === 'copy' && (
        <CopyDialog listings={[listing]} locations={locations} onClose={() => setOpen(null)} />
      )}
      {open === 'remove' && (
        <RemoveDialog listing={listing} locations={locations} onClose={() => setOpen(null)} />
      )}
    </>
  );
}
