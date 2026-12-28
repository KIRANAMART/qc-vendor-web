import { cn } from '@kiranamart/ui-web';
import type { StockItem } from '../../types';
import { pieces } from '../lib/names';

/** What customers can buy now. */
export function ToSell({ item }: { item: StockItem }) {
  if (item.on_hand === null) return <span className='text-muted-foreground'>None</span>;
  return (
    <strong className={cn('tabular-nums', item.to_sell === 0 && 'text-destructive')}>
      {pieces(item.to_sell)}
    </strong>
  );
}
