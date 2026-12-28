'use client';

import { Button, Input, PriceTag, cn } from '@kiranamart/ui-web';
import { useId } from 'react';
import { inBox } from '../lib/price-math';
import { priceName } from '../lib/names';
import { isLocked, rowText } from '../lib/row-state';
import type { VendorPrice } from '../types';
import type { PriceRowsProps } from './price-table';

/** The price in rupees, changed right in the list, with what it means next to it. */
export function PriceInput({
  price,
  edits,
  canManage,
  onAskMrp
}: Pick<PriceRowsProps, 'edits' | 'canManage' | 'onAskMrp'> & { price: VendorPrice }) {
  const hintId = useId();
  const id = price.listing_id;
  const state = edits.stateOf(price);
  const { price_paise: paise, mrp_paise: mrp } = price;
  // Follows the MRP by itself, but a higher one waits until the old packs are gone.
  const raise = canManage && price.mrp_only && mrp !== null && paise !== mrp;
  const name = priceName(price);
  const text = (
    <span
      id={hintId}
      role={state.kind === 'wrong' ? 'alert' : undefined}
      className={cn(
        'min-w-0 text-xs leading-snug',
        state.kind === 'wrong' && 'text-destructive font-medium',
        state.kind === 'changed' && 'text-primary font-medium',
        state.kind === 'same' && 'text-muted-foreground'
      )}
    >
      {rowText(price, state)}
      {state.kind === 'changed' && state.note && <span className='block'>{state.note}</span>}
      {state.kind === 'wrong' &&
        state.aboveMrp &&
        !price.loose &&
        price.mrp_request?.status !== 'waiting' && (
          <button
            type='button'
            className='block cursor-pointer text-left underline underline-offset-4'
            onClick={() => onAskMrp(id)}
          >
            My pack shows a higher MRP
          </button>
        )}
    </span>
  );

  if (!canManage || isLocked(price)) {
    return (
      <span className='flex flex-wrap items-center gap-x-3 gap-y-1'>
        {paise === null ? 'Not set' : <PriceTag amount={paise} />}
        {text}
        {raise && state.kind === 'same' && (
          <Button
            type='button'
            variant='outline'
            disabled={edits.pending}
            aria-label={`Sell ${name} at the MRP`}
            onClick={() => edits.type(id, inBox(mrp))}
          >
            Sell at MRP
          </Button>
        )}
      </span>
    );
  }
  return (
    <span className='flex items-center gap-2.5'>
      <span aria-hidden='true'>₹</span>
      <Input
        type='text'
        inputMode='decimal'
        autoComplete='off'
        maxLength={12}
        placeholder='Set price'
        aria-label={`Your price for ${name}`}
        aria-describedby={hintId}
        aria-invalid={state.kind === 'wrong' || undefined}
        disabled={edits.pending}
        value={edits.textOf(id) ?? inBox(paise)}
        className={cn(
          'h-11 w-28 shrink-0 tabular-nums md:h-10',
          state.kind === 'changed' && 'border-primary ring-primary/30 ring-2'
        )}
        onFocus={(event) => event.target.select()}
        onChange={(event) => edits.type(id, event.target.value)}
      />
      {text}
    </span>
  );
}
