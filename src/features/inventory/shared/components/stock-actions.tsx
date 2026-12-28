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
import type { PanelName } from './stock-panels';
import { itemName } from '../lib/names';
import { productPath } from '../lib/paths';
import { isStopped } from '../lib/stock-state';
import type { StockItem } from '../../types';

/** Row menu. Everything that changes something is only for those who may. */
export function StockActions({
  item,
  canAdd,
  canManage,
  onOpen
}: {
  item: StockItem;
  /** Not for goods in our dark stores: our team counts those. */
  canAdd: boolean;
  canManage: boolean;
  onOpen: (panel: PanelName, listingId: string) => void;
}) {
  const id = item.listing_id;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant='outline' size='icon-lg' aria-label={`Actions for ${itemName(item)}`} />
        }
      >
        <MoreHorizontal aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='min-w-52'>
        {canManage && canAdd && !isStopped(item) && (
          <DropdownMenuItem onClick={() => onOpen('add', id)}>Add new goods</DropdownMenuItem>
        )}
        {canManage && (
          <DropdownMenuItem onClick={() => onOpen('level', id)}>
            Set low stock level
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => onOpen('history', id)}>Stock history</DropdownMenuItem>
        <DropdownMenuItem render={<Link href={productPath(item)}>Open in Products</Link>} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
