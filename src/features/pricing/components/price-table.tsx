import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import { ProductPicture } from '@/features/listings/shared/components/product-picture';
import { formatDayMonth } from '@/lib/format';
import type { PriceEdits } from '../hooks/use-price-edits';
import { sizeOf } from '../lib/names';
import type { VendorPrice } from '../types';
import { MrpText } from './mrp-text';
import { PriceActions, type RowActions } from './price-actions';
import { PriceInput } from './price-input';

export interface PriceRowsProps extends RowActions {
  prices: VendorPrice[];
  edits: PriceEdits;
  canCopy: boolean;
  canManage: boolean;
}

/** The list from 768 px up. */
export function PriceTable({ prices, edits, canCopy, canManage, ...actions }: PriceRowsProps) {
  return (
    <Table aria-label='Prices'>
      <TableHeader>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead>MRP</TableHead>
          <TableHead>Your price</TableHead>
          <TableHead>Changed</TableHead>
          <TableHead>
            <span className='sr-only'>Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {prices.map((price) => (
          <TableRow key={price.listing_id}>
            <TableHead scope='row' className='h-auto py-2.5 whitespace-normal'>
              <span className='flex items-center gap-3'>
                <ProductPicture src={price.image?.thumb} />
                <span className='flex flex-col'>
                  <span className='font-semibold'>{price.product}</span>
                  <span className='text-muted-foreground text-xs font-normal'>
                    {[sizeOf(price), price.brand].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </span>
            </TableHead>
            <TableCell>
              <MrpText price={price} />
            </TableCell>
            <TableCell className='w-2/5 whitespace-normal'>
              <PriceInput
                price={price}
                edits={edits}
                canManage={canManage}
                onAskMrp={actions.onAskMrp}
              />
            </TableCell>
            <TableCell>{price.changed_at && formatDayMonth(price.changed_at)}</TableCell>
            <TableCell className='text-right'>
              <PriceActions price={price} canCopy={canCopy} canManage={canManage} {...actions} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
