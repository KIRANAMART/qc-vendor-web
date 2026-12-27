import {
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import type { OwnLocation } from '@/features/locations/types';
import { ProductPicture } from '../../shared/components/product-picture';
import { listingName, sizeName } from '../../shared/lib/names';
import type { Listing } from '../../types';
import type { Selection } from '../hooks/use-selection';
import { ListingActions } from './listing-actions';
import { ListingStatusText } from './listing-status';
import { ListingSwitch } from './listing-switch';
import { PriceText } from './price-text';

export interface ListingRowsProps {
  listings: Listing[];
  /** Where a product can be copied to; empty when the stock is in our dark stores. */
  locations: OwnLocation[];
  canManage: boolean;
  selection: Selection;
}

/** The list from 768 px up. */
export function ListingTable({ listings, locations, canManage, selection }: ListingRowsProps) {
  const all = selection.selected.length === listings.length;
  return (
    <Table aria-label='Products'>
      <TableHeader>
        <TableRow>
          {canManage && (
            <TableHead className='w-10'>
              <Checkbox
                aria-label='Select all on this page'
                checked={all}
                indeterminate={!all && selection.selected.length > 0}
                onCheckedChange={(on) => selection.toggleAll(on === true)}
              />
            </TableHead>
          )}
          <TableHead>Product</TableHead>
          <TableHead>Your price</TableHead>
          <TableHead>Stock</TableHead>
          <TableHead>Status</TableHead>
          {canManage && (
            <>
              <TableHead>On sale</TableHead>
              <TableHead>
                <span className='sr-only'>Actions</span>
              </TableHead>
            </>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {listings.map((listing) => (
          <TableRow key={listing.id}>
            {canManage && (
              <TableCell>
                <Checkbox
                  aria-label={`Select ${listingName(listing)}`}
                  checked={selection.has(listing.id)}
                  onCheckedChange={(on) => selection.toggle(listing.id, on === true)}
                />
              </TableCell>
            )}
            <TableHead scope='row' className='h-auto py-2.5 whitespace-normal'>
              <span className='flex items-center gap-3'>
                <ProductPicture src={listing.product.image?.sizes?.thumb} />
                <span className='flex flex-col'>
                  <span className='font-semibold'>{listing.product.name}</span>
                  <span className='text-muted-foreground text-xs font-normal'>
                    {[sizeName(listing.pack_size), listing.product.brand]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
              </span>
            </TableHead>
            <TableCell>
              <PriceText listing={listing} />
            </TableCell>
            <TableCell className='tabular-nums'>{listing.stock ?? 'Not set'}</TableCell>
            <TableCell className='whitespace-normal'>
              <ListingStatusText listing={listing} />
            </TableCell>
            {canManage && (
              <>
                <TableCell>
                  <ListingSwitch listing={listing} />
                </TableCell>
                <TableCell className='text-right'>
                  <ListingActions listing={listing} locations={locations} />
                </TableCell>
              </>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
