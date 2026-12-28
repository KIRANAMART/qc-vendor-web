'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Skeleton,
  toast
} from '@kiranamart/ui-web';
import { useState } from 'react';
import { CheckRow } from '@/components/check-row';
import { FormAlert } from '@/features/auth/components/form-alert';
import { formatPaise } from '@/features/listings/shared/lib/money';
import { plural } from '@/features/listings/shared/lib/names';
import type { OwnLocation } from '@/features/locations/types';
import { failureText } from '@/lib/api/failure-text';
import { useCopyPrices } from '../api/use-copy-prices';
import { useSamePack } from '../api/use-same-pack';
import { priceName } from '../lib/names';
import { isUnusual } from '../lib/price-math';
import type { VendorPrice } from '../types';

/** Uses the saved price of this product at other locations that sell it, too. */
export function CopyPriceDialog({
  price,
  locations,
  onClose
}: {
  price: VendorPrice & { price_paise: number };
  locations: OwnLocation[];
  onClose: () => void;
}) {
  const same = useSamePack(price);
  const copy = useCopyPrices();
  const [picked, setPicked] = useState<string[]>([]);
  const [refused, setRefused] = useState<string | null>(null);
  const paise = price.price_paise;
  const places = locations
    .filter(({ id }) => id !== price.location_id)
    .map(({ id, name }) => {
      const there = same.data?.find(({ location_id }) => location_id === id);
      const now = there?.price_paise ?? null;
      const unusual = there !== undefined && isUnusual(now, paise);
      const hint = !there
        ? 'Not sold there'
        : now === null
          ? 'No price yet'
          : now === paise
            ? 'Has this price already'
            : `Now ${formatPaise(now)}${unusual ? ', more than 50% away' : ''}`;
      return { id, name, hint, unusual, locked: !there || now === paise };
    });
  const unusual = places.some((place) => place.unusual && picked.includes(place.id));

  const submit = async () => {
    setRefused(null);
    try {
      const { done, failed } = await copy.mutateAsync({
        listing_ids: [price.listing_id],
        location_ids: picked,
        ...(unusual && { confirm_unusual: true })
      });
      if (failed.length === 0) {
        toast.success(`Price copied to ${plural(done.length, 'location')}`);
        onClose();
        return;
      }
      const reasons = [...new Set(failed.map(({ message }) => message))].join(' ');
      const some = done.length > 0 ? `Copied to ${plural(done.length, 'location')} only. ` : '';
      setRefused(`${some}${reasons}`);
      setPicked([]);
    } catch {
      // Shown in the dialog.
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !copy.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Copy to other locations</DialogTitle>
          <DialogDescription>
            {priceName(price)}, {formatPaise(paise)}.
          </DialogDescription>
        </DialogHeader>
        {copy.error && <FormAlert>{failureText('copy the price', copy.error)}</FormAlert>}
        {refused && <FormAlert tone='warning'>{refused}</FormAlert>}
        {same.error && !same.data ? (
          <FormAlert>{failureText('load the prices there', same.error)}</FormAlert>
        ) : same.data ? (
          <div className='divide-y rounded-lg border px-3'>
            {places.map(({ id, name, hint, locked }) => (
              <CheckRow
                key={id}
                label={name}
                hint={hint}
                checked={picked.includes(id)}
                disabled={locked || copy.isPending}
                onChange={(on) =>
                  setPicked(on ? [...picked, id] : picked.filter((other) => other !== id))
                }
              />
            ))}
          </div>
        ) : (
          <div role='status' aria-label='Loading the prices there'>
            <Skeleton className='h-24 w-full' />
          </div>
        )}
        <DialogFooter>
          <Button variant='outline' disabled={copy.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={picked.length === 0}
            loading={copy.isPending}
            onClick={() => void submit()}
          >
            {picked.length === 0
              ? 'Copy'
              : `${unusual ? 'Yes, copy' : 'Copy'} to ${plural(picked.length, 'location')}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
