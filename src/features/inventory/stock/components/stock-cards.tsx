import { ProductPicture } from '@/features/listings/shared/components/product-picture';
import { InOrders } from '../../shared/components/in-orders';
import { StockStatus } from '../../shared/components/stock-status';
import { itemName, pieces } from '../../shared/lib/names';
import type { StockItem } from '../../types';
import { CountInput } from './count-input';
import { InStockSwitch } from './in-stock-switch';
import { StockActions } from '../../shared/components/stock-actions';
import type { StockRowsProps } from './stock-table';

function switchText({ status, to_sell: toSell, on_hand: onHand, sold_out: soldOut }: StockItem) {
  if (status === 'stopped' || onHand === null) return 'Not on sale';
  if (toSell > 0) return 'In stock';
  return soldOut ? 'Sold out' : 'Nothing left';
}

/** The list on phones: a large box with the number keys, the switch near the thumb. */
export function StockCards({ items, edits, canManage, onOpen }: StockRowsProps) {
  return (
    <ul aria-label='Stock' className='flex flex-col gap-3'>
      {items.map((item) => (
        <li key={item.listing_id} className='flex flex-col gap-3 rounded-xl border p-3 text-sm'>
          <div className='flex items-start gap-3'>
            <ProductPicture src={item.image?.thumb} size='md' />
            <div className='flex min-w-0 flex-1 flex-col gap-1'>
              <span className='font-semibold'>{itemName(item)}</span>
              <StockStatus item={item} />
            </div>
          </div>
          <div className='flex flex-col gap-1'>
            <span aria-hidden='true' className='text-xs font-medium'>
              On the shelf
            </span>
            <div className='flex items-start gap-3'>
              <CountInput item={item} edits={edits} canManage={canManage} />
              <span className='flex flex-col pt-1'>
                <strong>
                  {item.on_hand === null ? 'Count it once' : `${pieces(item.to_sell)} to sell`}
                </strong>
                <span className='text-muted-foreground text-xs'>
                  {item.on_hand === null ? (
                    'Then it can be sold'
                  ) : (
                    <>
                      <InOrders item={item} onOpen={() => onOpen('orders', item.listing_id)} /> in
                      orders
                    </>
                  )}
                </span>
              </span>
            </div>
          </div>
          <div className='flex min-h-11 items-center justify-between gap-2 border-t pt-2'>
            <span className='flex items-center gap-3'>
              {canManage && <InStockSwitch item={item} />}
              <span aria-hidden={canManage || undefined}>{switchText(item)}</span>
            </span>
            <StockActions item={item} canAdd canManage={canManage} onOpen={onOpen} />
          </div>
        </li>
      ))}
    </ul>
  );
}
