import { ProductPicture } from '@/features/listings/shared/components/product-picture';
import type { StockItem } from '../../types';
import { sizeOf } from '../lib/names';

/** Picture, name, size and brand in the first column of a table. */
export function ItemCell({ item }: { item: StockItem }) {
  return (
    <span className='flex items-center gap-3'>
      <ProductPicture src={item.image?.thumb} />
      <span className='flex flex-col'>
        <span className='font-semibold'>{item.product}</span>
        <span className='text-muted-foreground text-xs font-normal'>
          {[sizeOf(item), item.brand].filter(Boolean).join(' · ')}
        </span>
      </span>
    </span>
  );
}
