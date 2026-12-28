import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import { InOrders } from '../../shared/components/in-orders';
import { ItemCell } from '../../shared/components/item-cell';
import { LowAt } from '../../shared/components/low-at';
import type { PanelName } from '../../shared/components/stock-panels';
import { StockStatus } from '../../shared/components/stock-status';
import { ToSell } from '../../shared/components/to-sell';
import type { StockItem } from '../../types';
import type { CountEdits } from '../hooks/use-count-edits';
import { CountInput } from './count-input';
import { InStockSwitch } from './in-stock-switch';
import { StockActions } from '../../shared/components/stock-actions';

export interface StockRowsProps {
  items: StockItem[];
  edits: CountEdits;
  canManage: boolean;
  onOpen: (panel: PanelName, listingId: string) => void;
}

/** The list from 768 px up. */
export function StockTable({ items, edits, canManage, onOpen }: StockRowsProps) {
  return (
    <Table aria-label='Stock'>
      <TableHeader>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead>On the shelf</TableHead>
          <TableHead>In orders</TableHead>
          <TableHead>To sell</TableHead>
          <TableHead>Low at</TableHead>
          <TableHead>Status</TableHead>
          {canManage && <TableHead>In stock</TableHead>}
          <TableHead>
            <span className='sr-only'>Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.listing_id}>
            <TableHead scope='row' className='h-auto py-2.5 whitespace-normal'>
              <ItemCell item={item} />
            </TableHead>
            <TableCell className='w-48 whitespace-normal'>
              <CountInput item={item} edits={edits} canManage={canManage} />
            </TableCell>
            <TableCell>
              <InOrders item={item} onOpen={() => onOpen('orders', item.listing_id)} />
            </TableCell>
            <TableCell>
              <ToSell item={item} />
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
              <TableCell>
                <InStockSwitch item={item} />
              </TableCell>
            )}
            <TableCell className='text-right'>
              <StockActions item={item} canAdd canManage={canManage} onOpen={onOpen} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
