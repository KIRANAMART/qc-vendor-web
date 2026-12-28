'use client';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@kiranamart/ui-web';
import { MoreHorizontal } from 'lucide-react';
import Link from 'next/link';
import { priceName } from '../lib/names';
import { productPath } from '../lib/paths';
import type { VendorPrice } from '../types';

export interface RowActions {
  onCopy: (price: VendorPrice) => void;
  onAskMrp: (listingId: string) => void;
  onHistory: (listingId: string) => void;
}

/** Row menu. Everything that changes something is only for those who may. */
export function PriceActions({
  price,
  canCopy,
  canManage,
  onCopy,
  onAskMrp,
  onHistory
}: RowActions & {
  price: VendorPrice;
  /** There is another location. */
  canCopy: boolean;
  canManage: boolean;
}) {
  const id = price.listing_id;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant='outline' size='icon-lg' aria-label={`Actions for ${priceName(price)}`} />
        }
      >
        <MoreHorizontal aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='min-w-52'>
        {canManage && canCopy && price.price_paise !== null && !price.mrp_only && (
          <DropdownMenuItem onClick={() => onCopy(price)}>Copy to other locations</DropdownMenuItem>
        )}
        {canManage &&
          price.mrp_paise !== null &&
          !price.loose &&
          price.mrp_request?.status !== 'waiting' && (
            <DropdownMenuItem onClick={() => onAskMrp(id)}>
              Pack shows a higher MRP
            </DropdownMenuItem>
          )}
        <DropdownMenuItem onClick={() => onHistory(id)}>Price history</DropdownMenuItem>
        <DropdownMenuItem render={<Link href={productPath(price)}>Open in Products</Link>} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
