import { ProductPicture } from '@/features/listings/shared/components/product-picture';
import { InOrders } from '../../shared/components/in-orders';
import { LowAt } from '../../shared/components/low-at';
import { StockStatus } from '../../shared/components/stock-status';
import { itemName, pieces } from '../../shared/lib/names';
import type { LowRowsProps } from './low-table';
import { RowButton } from './row-button';

export function LowCards({ items, canManage, placeOf, onOpen }: LowRowsProps) {
  return (
    <ul aria-label='Low stock' className='flex flex-col gap-3'>
      {items.map((item) => (
        <li key={item.listing_id} className='flex flex-col gap-3 rounded-xl border p-3 text-sm'>
          <div className='flex items-start gap-3'>
            <ProductPicture src={item.image?.thumb} size='md' />
            <div className='flex min-w-0 flex-1 flex-col gap-1'>
              <span className='font-semibold'>{itemName(item)}</span>
              {placeOf && <span className='text-muted-foreground text-xs'>{placeOf(item)}</span>}
              <strong>{pieces(item.to_sell)} to sell</strong>
              <StockStatus item={item} />
              <span className='text-muted-foreground text-xs'>
                <InOrders item={item} onOpen={() => onOpen('orders', item.listing_id)} /> in orders
              </span>
            </div>
          </div>
          <div className='flex min-h-11 items-center justify-between gap-2 border-t pt-2'>
            <span>
              Low at:{' '}
              <LowAt
                item={item}
                canManage={canManage}
                onOpen={() => onOpen('level', item.listing_id)}
              />
            </span>
            {canManage && <RowButton item={item} onAdd={() => onOpen('add', item.listing_id)} />}
          </div>
        </li>
      ))}
    </ul>
  );
}
