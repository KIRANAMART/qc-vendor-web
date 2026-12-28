'use client';

import { Switch } from '@/components/switch';
import type { StockItem } from '../../types';
import { useSoldOutSwitch } from '../../shared/hooks/use-sold-out-switch';
import { itemName } from '../../shared/lib/names';
import { canSwitch, isStopped } from '../../shared/lib/stock-state';

/** Off = sold out for customers, whatever the number says. The number stays. */
export function InStockSwitch({ item }: { item: StockItem }) {
  const { pending, set } = useSoldOutSwitch(item);
  return (
    <Switch
      checked={item.to_sell > 0 && !isStopped(item)}
      disabled={pending || !canSwitch(item)}
      label={`In stock: ${itemName(item)}`}
      onChange={set}
    />
  );
}
