'use client';

import { Button } from '@kiranamart/ui-web';
import { useSoldOutSwitch } from '../../shared/hooks/use-sold-out-switch';
import { itemName } from '../../shared/lib/names';
import type { StockItem } from '../../types';

/** The one thing to do next: take the sold out mark away, or add what came in. */
export function RowButton({ item, onAdd }: { item: StockItem; onAdd: () => void }) {
  const { pending, set } = useSoldOutSwitch(item);
  const name = itemName(item);
  if (item.sold_out !== null) {
    return (
      <Button
        variant='outline'
        size='lg'
        loading={pending}
        disabled={pending}
        aria-label={`Sell it again: ${name}`}
        onClick={() => set(true)}
      >
        Sell it again
      </Button>
    );
  }
  return (
    <Button variant='outline' size='lg' aria-label={`Add goods: ${name}`} onClick={onAdd}>
      Add goods
    </Button>
  );
}
