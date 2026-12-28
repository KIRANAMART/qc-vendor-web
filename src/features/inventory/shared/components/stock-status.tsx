import { Badge } from '@kiranamart/ui-web';
import type { StockItem } from '../../types';
import { STATUS_LABELS, STATUS_TONES, statusNote } from '../lib/stock-state';

export function StockStatus({ item }: { item: StockItem }) {
  const note = statusNote(item);
  return (
    <span className='flex flex-wrap items-center gap-x-2 gap-y-1 md:flex-col md:items-start'>
      <Badge variant={STATUS_TONES[item.status]}>{STATUS_LABELS[item.status]}</Badge>
      {note && <span className='text-muted-foreground text-xs'>{note}</span>}
    </span>
  );
}
