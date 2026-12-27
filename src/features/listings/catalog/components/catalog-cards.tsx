import { ProductPicture } from '../../shared/components/product-picture';
import { sizesText } from '../../shared/lib/names';
import { fromMrpText } from '../lib/from-mrp';
import { AddButton } from './add-button';
import type { CatalogRowsProps } from './catalog-table';

/** The catalog on phones. */
export function CatalogCards({ products, canManage, onAdd }: CatalogRowsProps) {
  return (
    <ul aria-label='Catalog' className='flex flex-col gap-3'>
      {products.map((product) => (
        <li key={product.id} className='flex items-center gap-3 rounded-xl border p-3 text-sm'>
          <ProductPicture src={product.image?.sizes?.thumb} size='md' />
          <div className='flex min-w-0 flex-1 flex-col gap-0.5'>
            <span className='font-semibold'>{product.name}</span>
            <span className='text-muted-foreground text-xs'>
              {product.brand?.name ?? 'No brand'} · {sizesText(product)}
            </span>
            <span className='text-muted-foreground text-xs'>{fromMrpText(product)}</span>
          </div>
          {canManage && <AddButton product={product} onAdd={() => onAdd(product)} />}
        </li>
      ))}
    </ul>
  );
}
