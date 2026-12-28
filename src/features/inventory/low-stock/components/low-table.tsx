import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import { InOrders } from '../../shared/components/in-orders';
import { ItemCell } from '../../shared/components/item-cell';
import { LowAt } from '../../shared/components/low-at';
import type { PanelName } from '../../shared/components/stock-panels';
import { StockStatus } from '../../shared/components/stock-status';
import { ToSell } from '../../shared/components/to-sell';
import type { StockItem } from '../../types';
import { RowButton } from './row-button';

export interface LowRowsProps {
  items: StockItem[];
  canManage: boolean;
  /** Name of the location of a row; only for the list of all locations. */
  placeOf?: (item: StockItem) => string | undefined;
  onOpen: (panel: PanelName, listingId: string) => void;
}

/** The list from 768 px up. */
export function LowTable({ items, canManage, placeOf, onOpen }: LowRowsProps) {
  return (
    <Table aria-label='Low stock'>
      <TableHeader>
        <TableRow>
          <TableHead>Product</TableHead>
          {placeOf && <TableHead>Location</TableHead>}
          <TableHead>To sell</TableHead>
          <TableHead>In orders</TableHead>
          <TableHead>Low at</TableHead>
          <TableHead>Status</TableHead>
          {canManage && (
            <TableHead>
              <span className='sr-only'>Actions</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.listing_id}>
            <TableHead scope='row' className='h-auto py-2.5 whitespace-normal'>
              <ItemCell item={item} />
            </TableHead>
            {placeOf && <TableCell className='whitespace-normal'>{placeOf(item)}</TableCell>}
            <TableCell>
              <ToSell item={item} />
            </TableCell>
            <TableCell>
              <InOrders item={item} onOpen={() => onOpen('orders', item.listing_id)} />
            </TableCell>
            <TableCell>
              <LowAt
                item={item}
                canManage={canManage}
                onOpen={() => onOpen('level', item.listing_id)}
              />
            </TableCell>
            <TableCell className='whitespace-normal'>
              <StockStatus item={item} />
            </TableCell>
            {canManage && (
              <TableCell className='text-right'>
                <RowButton item={item} onAdd={() => onOpen('add', item.listing_id)} />
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
