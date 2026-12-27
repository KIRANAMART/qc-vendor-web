'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  toast
} from '@kiranamart/ui-web';
import { useState } from 'react';
import { CheckRow } from '@/components/check-row';
import { FormAlert } from '@/features/auth/components/form-alert';
import type { OwnLocation } from '@/features/locations/types';
import { failureText } from '@/lib/api/failure-text';
import { listingName } from '../../shared/lib/names';
import type { Listing } from '../../types';
import { useRemoveListings } from '../api/use-remove-listings';
import { useListingSwitch } from '../hooks/use-listing-switch';

/** Removes one product here, and at the other locations that are ticked. */
export function RemoveDialog({
  listing,
  locations,
  onClose
}: {
  listing: Listing;
  locations: OwnLocation[];
  onClose: () => void;
}) {
  const remove = useRemoveListings();
  const { set } = useListingSwitch(listing);
  const [also, setAlso] = useState<string[]>([]);
  const [refused, setRefused] = useState<string | null>(null);
  const name = listingName(listing);
  const placeOf = (id: string | null) => locations.find((location) => location.id === id)?.name;
  const here = placeOf(listing.location_id);

  const submit = async () => {
    try {
      const { done, failed } = await remove.mutateAsync([listing.id, ...also]);
      if (failed.length === 0) {
        toast.success(`${name} removed`);
        onClose();
        return;
      }
      const stays = failed.map(({ listing_id, message }) => {
        const other = listing.also_at.find((place) => place.listing_id === listing_id);
        const place = also.length > 0 && placeOf(other?.location_id ?? listing.location_id);
        return place ? `${place}: ${message}` : message;
      });
      setRefused([...(done.length > 0 ? ['Not removed everywhere.'] : []), ...stays].join(' '));
    } catch {
      // Shown in the dialog.
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !remove.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{refused ? "You can't remove it yet" : `Remove ${name}?`}</DialogTitle>
          <DialogDescription>
            {refused ??
              `Customers can't buy it from ${here ?? 'your shop'} any more. Your price and stock for it are deleted. Old orders are not changed.`}
          </DialogDescription>
        </DialogHeader>
        {remove.error && <FormAlert>{failureText(`remove ${name}`, remove.error)}</FormAlert>}
        {!refused &&
          listing.also_at.map(({ listing_id, location_id }) => (
            <CheckRow
              key={listing_id}
              label={`Also remove it from ${placeOf(location_id) ?? 'the other location'}`}
              checked={also.includes(listing_id)}
              disabled={remove.isPending}
              onChange={(on) =>
                setAlso(on ? [...also, listing_id] : also.filter((id) => id !== listing_id))
              }
            />
          ))}
        <DialogFooter>
          <Button variant='outline' disabled={remove.isPending} onClick={onClose}>
            {refused ? 'Close' : 'Cancel'}
          </Button>
          {!refused && (
            <Button variant='destructive' loading={remove.isPending} onClick={() => void submit()}>
              Remove
            </Button>
          )}
          {refused && listing.status === 'live' && (
            <Button
              onClick={() => {
                set(false);
                onClose();
              }}
            >
              Pause it
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
