'use client';

import { Badge, Button } from '@kiranamart/ui-web';
import type { CatalogProduct } from '../../types';

export function AddButton({ product, onAdd }: { product: CatalogProduct; onAdd: () => void }) {
  const { added, name } = product;
  if (added === 'all') return <Badge variant='success'>You sell it</Badge>;
  return (
    <Button
      variant='outline'
      size='lg'
      className='min-h-11 md:min-h-9'
      aria-label={added === 'some' ? `Add a size of ${name}` : `Add ${name}`}
      onClick={onAdd}
    >
      {added === 'some' ? 'Add size' : 'Add'}
    </Button>
  );
}
