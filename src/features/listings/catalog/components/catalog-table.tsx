import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import { ProductPicture } from '../../shared/components/product-picture';
import { sizesText } from '../../shared/lib/names';
import type { CatalogProduct } from '../../types';
import { fromMrpText } from '../lib/from-mrp';
import { AddButton } from './add-button';

export interface CatalogRowsProps {
  products: CatalogProduct[];
  canManage: boolean;
  onAdd: (product: CatalogProduct) => void;
}

/** The catalog from 768 px up. */
export function CatalogTable({ products, canManage, onAdd }: CatalogRowsProps) {
  return (
    <Table aria-label='Catalog'>
      <TableHeader>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead>Category</TableHead>
          <TableHead>Pack sizes</TableHead>
          {canManage && (
            <TableHead>
              <span className='sr-only'>Add</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {products.map((product) => (
          <TableRow key={product.id}>
            <TableHead scope='row' className='h-auto py-2.5 whitespace-normal'>
              <span className='flex items-center gap-3'>
                <ProductPicture src={product.image?.sizes?.thumb} />
                <span className='flex flex-col'>
                  <span className='font-semibold'>{product.name}</span>
                  <span className='text-muted-foreground text-xs font-normal'>
                    {product.brand?.name ?? 'No brand'}
                  </span>
                </span>
              </span>
            </TableHead>
            <TableCell className='whitespace-normal'>
              {product.category.path.at(-1)}
              <span className='text-muted-foreground block text-xs'>
                {product.category.path.slice(0, -1).join(' / ')}
              </span>
            </TableCell>
            <TableCell className='whitespace-normal'>
              {sizesText(product)}
              <span className='text-muted-foreground block text-xs'>{fromMrpText(product)}</span>
            </TableCell>
            {canManage && (
              <TableCell className='text-right'>
                <AddButton product={product} onAdd={() => onAdd(product)} />
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
