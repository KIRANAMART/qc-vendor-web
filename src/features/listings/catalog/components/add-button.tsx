'use client';

import { Badge, Button } from '@kiranamart/ui-web';
import type { CatalogProduct } from '../../types';
import { addLabel } from '../lib/add-label';

export function AddButton({ product, onAdd }: { product: CatalogProduct; onAdd: () => void }) {
  if (product.added === 'all') return <Badge variant='success'>You sell it</Badge>;
  const { text, full } = addLabel(product);
  return (
    <Button
      variant='outline'
      size='lg'
      className='min-h-11 md:min-h-9'
      aria-label={full}
      onClick={onAdd}
    >
      {text}
    </Button>
  );
}
