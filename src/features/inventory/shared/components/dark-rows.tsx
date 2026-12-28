import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import { ProductPicture } from '@/features/listings/shared/components/product-picture';
import type { StockItem } from '../../types';
import { itemName, pieces } from '../lib/names';
import { ItemCell } from './item-cell';
import { LowAt } from './low-at';
import { StockActions } from './stock-actions';
import type { PanelName } from './stock-panels';
import { StockStatus } from './stock-status';
import { ToSell } from './to-sell';

interface Props {
  items: StockItem[];
  canManage: boolean;
  onOpen: (panel: PanelName, listingId: string) => void;
}

/** Goods in our dark stores: the numbers can only be read. */
export function DarkRows(props: Props) {
  return (
    <>
      <div className='hidden rounded-xl border md:block'>
        <DarkTable {...props} />
      </div>
      <DarkCards {...props} />
    </>
  );
}

function DarkTable({ items, canManage, onOpen }: Props) {
  return (
    <Table aria-label='Stock'>
      <TableHeader>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead>In our stores</TableHead>
          <TableHead>In orders</TableHead>
          <TableHead>To sell</TableHead>
          <TableHead>Low at</TableHead>
          <TableHead>Where</TableHead>
          <TableHead>Status</TableHead>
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
            <TableCell className='tabular-nums'>{pieces(item.on_hand ?? 0)}</TableCell>
            <TableCell className='tabular-nums'>{pieces(item.reserved)}</TableCell>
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
              {item.stores.length === 0
                ? 'Not in any store'
                : item.stores.map((store) => (
                    <span key={store.id} className='block'>
                      {store.name} {pieces(store.on_hand)}
                    </span>
                  ))}
            </TableCell>
            <TableCell className='whitespace-normal'>
              <StockStatus item={item} />
            </TableCell>
            <TableCell className='text-right'>
              <StockActions item={item} canAdd={false} canManage={canManage} onOpen={onOpen} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const places = ({ stores }: StockItem) =>
  stores.length === 0
    ? 'Not in any store'
    : stores.map(({ name, on_hand }) => `${name} ${pieces(on_hand)}`).join(', ');

function DarkCards({ items, canManage, onOpen }: Props) {
  return (
    <ul aria-label='Stock' className='flex flex-col gap-3 md:hidden'>
      {items.map((item) => (
        <li key={item.listing_id} className='flex items-start gap-3 rounded-xl border p-3 text-sm'>
          <ProductPicture src={item.image?.thumb} size='md' />
          <div className='flex min-w-0 flex-1 flex-col gap-1'>
            <span className='font-semibold'>{itemName(item)}</span>
            <strong>{pieces(item.to_sell)} to sell</strong>
            <StockStatus item={item} />
            <span className='text-muted-foreground text-xs'>
              {pieces(item.on_hand ?? 0)} in our stores · {pieces(item.reserved)} in orders · low
              at:{' '}
              <LowAt
                item={item}
                canManage={canManage}
                onOpen={() => onOpen('level', item.listing_id)}
              />
            </span>
            <span className='text-muted-foreground text-xs'>{places(item)}</span>
          </div>
          <StockActions item={item} canAdd={false} canManage={canManage} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  );
}
