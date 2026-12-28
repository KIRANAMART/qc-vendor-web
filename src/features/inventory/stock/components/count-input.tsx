'use client';

import { Input, cn } from '@kiranamart/ui-web';
import { useId } from 'react';
import type { StockItem } from '../../types';
import { itemName, pieces } from '../../shared/lib/names';
import { isStopped } from '../../shared/lib/stock-state';
import type { CountEdits } from '../hooks/use-count-edits';
import { inBox, rowText } from '../lib/row-state';

/** All pieces on the shelf, typed right in the list, with what it means below it. */
export function CountInput({
  item,
  edits,
  canManage
}: {
  item: StockItem;
  edits: CountEdits;
  canManage: boolean;
}) {
  const hintId = useId();
  const { listing_id: id, on_hand: onHand } = item;
  if (!canManage)
    return <span className='tabular-nums'>{onHand === null ? 'None' : pieces(onHand)}</span>;
  const state = edits.stateOf(item);
  const text = rowText(item, state);
  return (
    <span className='flex flex-col gap-1'>
      <Input
        type='text'
        inputMode='numeric'
        autoComplete='off'
        maxLength={7}
        placeholder='Count'
        aria-label={`On the shelf: ${itemName(item)}`}
        aria-describedby={hintId}
        aria-invalid={state.kind === 'wrong' || undefined}
        disabled={edits.pending || isStopped(item)}
        value={edits.textOf(id) ?? inBox(onHand)}
        className={cn(
          'h-11 w-24 shrink-0 tabular-nums md:h-10 md:w-20',
          state.kind === 'changed' && 'border-primary ring-primary/30 ring-2'
        )}
        onFocus={(event) => event.target.select()}
        onChange={(event) => edits.type(id, event.target.value)}
      />
      <span
        id={hintId}
        role={state.kind === 'wrong' ? 'alert' : undefined}
        className={cn(
          'text-xs leading-snug font-medium empty:hidden',
          state.kind === 'wrong' ? 'text-destructive' : 'text-primary'
        )}
      >
        {text}
        {state.kind === 'changed' && state.note && (
          <span className='text-foreground block'>{state.note}</span>
        )}
      </span>
    </span>
  );
}
