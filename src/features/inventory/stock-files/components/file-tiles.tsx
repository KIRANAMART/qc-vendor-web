import { cn } from '@kiranamart/ui-web';
import { plural } from '@/features/listings/shared/lib/names';
import type { StockFile } from '../../types';
import { canGoOn, countsOf, hasStarted } from '../lib/file-state';

interface Tile {
  label: string;
  count: number;
  hint?: string;
  warn?: boolean;
}

function tilesOf(file: StockFile): Tile[] {
  const counts = countsOf(file);
  const started = hasStarted(file);
  const ways = [
    counts.up > 0 && `${counts.up} up`,
    counts.down > 0 && `${counts.down} down`,
    counts.sold_out > 0 && `${counts.sold_out} sold out`,
    counts.sell_again > 0 && `${counts.sell_again} on sale again`,
    counts.levels > 0 && plural(counts.levels, 'low level')
  ].filter(Boolean);
  return [
    {
      label: started ? 'Changed' : 'Will change',
      count: started ? counts.saved : counts.change,
      hint: ways.join(', ')
    },
    ...(canGoOn(file) ? [{ label: 'Not saved yet', count: counts.change, warn: true }] : []),
    { label: started ? 'Stayed the same' : 'Stay the same', count: counts.unchanged },
    {
      label: 'Left out',
      count: counts.left_out,
      hint: counts.left_out > 0 ? 'Rows with a problem' : 'No problems',
      warn: counts.left_out > 0
    },
    ...(started
      ? []
      : [
          {
            label: 'Look again',
            count: counts.look_again,
            hint: 'Allowed, but unusual',
            warn: counts.look_again > 0
          }
        ])
  ];
}

/** The numbers of the whole file at a glance. */
export function FileTiles({ file }: { file: StockFile }) {
  return (
    <dl className='grid grid-cols-2 gap-3 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none'>
      {tilesOf(file).map(({ label, count, hint, warn }) => (
        <div
          key={label}
          className={cn('flex flex-col rounded-xl border p-3', warn && 'border-warning')}
        >
          <dt className='text-sm font-medium'>{label}</dt>
          <dd className='flex flex-col'>
            <strong className='order-first text-2xl tabular-nums'>{count}</strong>
            {hint && <span className='text-muted-foreground text-xs'>{hint}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
