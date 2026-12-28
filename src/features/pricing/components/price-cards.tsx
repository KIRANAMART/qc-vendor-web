import { ProductPicture } from '@/features/listings/shared/components/product-picture';
import { priceName } from '../lib/names';
import { MrpText } from './mrp-text';
import { PriceActions } from './price-actions';
import { PriceInput } from './price-input';
import type { PriceRowsProps } from './price-table';

/** The list on phones, where most vendors change their prices: a large box with the number keys. */
export function PriceCards({ prices, edits, canCopy, canManage, ...actions }: PriceRowsProps) {
  return (
    <ul aria-label='Prices' className='flex flex-col gap-3'>
      {prices.map((price) => (
        <li key={price.listing_id} className='flex flex-col gap-3 rounded-xl border p-3 text-sm'>
          <div className='flex items-start gap-3'>
            <ProductPicture src={price.image?.thumb} size='md' />
            <div className='flex min-w-0 flex-1 flex-col gap-1'>
              <span className='font-semibold'>{priceName(price)}</span>
              <span className='text-muted-foreground flex gap-1 text-xs'>
                MRP <MrpText price={price} />
              </span>
            </div>
            <PriceActions price={price} canCopy={canCopy} canManage={canManage} {...actions} />
          </div>
          <PriceInput
            price={price}
            edits={edits}
            canManage={canManage}
            onAskMrp={actions.onAskMrp}
          />
        </li>
      ))}
    </ul>
  );
}
