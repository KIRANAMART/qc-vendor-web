'use client';

import { Checkbox } from '@kiranamart/ui-web';
import { ProductPicture } from '../../shared/components/product-picture';
import { listingName } from '../../shared/lib/names';
import { ListingActions } from './listing-actions';
import { ListingStatusText } from './listing-status';
import { ListingSwitch } from './listing-switch';
import type { ListingRowsProps } from './listing-table';
import { PriceText } from './price-text';

/** The list on phones: the switch is at the bottom, near the thumb. "Select" in the menu starts ticking. */
export function ListingCards({ listings, locations, canManage, selection }: ListingRowsProps) {
  const selecting = selection.selected.length > 0;
  return (
    <ul aria-label='Products' className='flex flex-col gap-3'>
      {listings.map((listing) => (
        <li key={listing.id} className='flex flex-col gap-2 rounded-xl border p-3 text-sm'>
          <div className='flex items-start gap-3'>
            {selecting && (
              <Checkbox
                aria-label={`Select ${listingName(listing)}`}
                className='mt-4'
                checked={selection.has(listing.id)}
                onCheckedChange={(on) => selection.toggle(listing.id, on === true)}
              />
            )}
            <ProductPicture src={listing.product.image?.sizes?.thumb} size='md' />
            <div className='flex min-w-0 flex-1 flex-col gap-1'>
              <span className='font-semibold'>{listingName(listing)}</span>
              <PriceText listing={listing} />
              {listing.stock !== null && <span>Stock {listing.stock}</span>}
              <ListingStatusText listing={listing} />
            </div>
          </div>
          {canManage && !selecting && (
            <div className='flex min-h-11 items-center justify-between gap-2 border-t pt-2'>
              <span className='flex items-center gap-3'>
                <ListingSwitch listing={listing} />
                <span aria-hidden='true'>
                  {listing.status === 'live' ? 'On sale' : 'Not on sale'}
                </span>
              </span>
              <ListingActions
                listing={listing}
                locations={locations}
                onSelect={() => selection.toggle(listing.id, true)}
              />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
