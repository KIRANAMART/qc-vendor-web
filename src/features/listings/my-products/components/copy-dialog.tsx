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
import { listingName, plural } from '../../shared/lib/names';
import type { Listing } from '../../types';
import { useCopyListings } from '../api/use-copy-listings';
import { copiedText } from '../lib/results';

/** Sells the same products at other locations of this vendor. */
export function CopyDialog({
  listings,
  locations,
  onClose,
  onDone = onClose
}: {
  listings: Listing[];
  locations: OwnLocation[];
  onClose: () => void;
  onDone?: () => void;
}) {
  const copy = useCopyListings();
  const from = listings[0].location_id;
  const others = locations.filter(({ id }) => id !== from);
  // Sold there already: nothing to copy.
  const soldAt = (id: string) =>
    listings.every(({ also_at }) => also_at.some(({ location_id }) => location_id === id));
  const free = others.filter(({ id }) => !soldAt(id));
  const [picked, setPicked] = useState(() => (free.length === 1 ? [free[0].id] : []));

  const submit = async () => {
    try {
      const { added } = await copy.mutateAsync({
        listing_ids: listings.map(({ id }) => id),
        location_ids: picked
      });
      toast.success(copiedText(added.length, picked.length));
      onDone();
    } catch {
      // Shown in the dialog.
    }
  };
  const what =
    listings.length === 1 ? listingName(listings[0]) : plural(listings.length, 'product');
  const place = locations.find(({ id }) => id === from)?.name;

  return (
    <Dialog open onOpenChange={(open) => !open && !copy.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Copy to other locations</DialogTitle>
          <DialogDescription>
            {what}
            {place && `, from ${place}`}. Price and stock are set for each location, so they are
            empty there at first.
          </DialogDescription>
        </DialogHeader>
        {copy.error && <FormAlert>{failureText('copy', copy.error)}</FormAlert>}
        <div className='divide-y rounded-lg border px-3'>
          {others.map(({ id, name, status }) => (
            <CheckRow
              key={id}
              label={name}
              hint={
                soldAt(id)
                  ? 'Already sold there'
                  : status === 'setup'
                    ? 'Not taking orders yet'
                    : undefined
              }
              checked={picked.includes(id)}
              disabled={soldAt(id) || copy.isPending}
              onChange={(on) =>
                setPicked(on ? [...picked, id] : picked.filter((other) => other !== id))
              }
            />
          ))}
        </div>
        <DialogFooter>
          <Button variant='outline' disabled={copy.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={picked.length === 0}
            loading={copy.isPending}
            onClick={() => void submit()}
          >
            {picked.length === 0 ? 'Copy' : `Copy to ${plural(picked.length, 'location')}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
