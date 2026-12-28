'use client';

import { Button } from '@kiranamart/ui-web';
import { plural } from '@/features/listings/shared/lib/names';
import type { PriceEdits } from '../hooks/use-price-edits';
import type { VendorPrice } from '../types';

/** Stays at the bottom of the screen while something is not saved. */
export function SaveBar({
  edits,
  shown,
  onShow
}: {
  edits: PriceEdits;
  /** The rows on the screen. */
  shown: VendorPrice[];
  /** Shows one product alone. */
  onShow: (price: VendorPrice) => void;
}) {
  const { changed, wrong, pending, batchSize } = edits;
  const total = changed.length + wrong.length;
  if (total === 0) return null;
  // Typed on another page or before another search.
  const hidden = wrong.find(
    ({ listing_id }) => !shown.some((price) => price.listing_id === listing_id)
  );
  return (
    <div
      role='region'
      aria-label='Unsaved changes'
      className='bg-muted sticky bottom-2 z-10 flex flex-col gap-3 rounded-xl border px-4 py-3 text-sm shadow-md sm:flex-row sm:items-center'
    >
      <p role='status' className='flex-1'>
        {pending ? (
          `Saving ${plural(batchSize, 'price')}…`
        ) : wrong.length > 0 ? (
          <>
            <strong>
              {plural(wrong.length, 'price')} {wrong.length === 1 ? 'needs' : 'need'} a correction.
            </strong>{' '}
            {hidden && (
              <button
                type='button'
                className='text-primary cursor-pointer font-medium underline underline-offset-4'
                onClick={() => onShow(hidden)}
              >
                Show {hidden.product}
              </button>
            )}
          </>
        ) : (
          <>
            <strong>{plural(changed.length, 'price')} changed.</strong> Customers see{' '}
            {changed.length === 1 ? 'it' : 'them'} after you save.
          </>
        )}
      </p>
      <div className='flex gap-2'>
        <Button
          variant='outline'
          size='lg'
          className='h-11'
          disabled={pending}
          onClick={edits.undoAll}
        >
          Undo all
        </Button>
        <Button
          size='lg'
          className='h-11 flex-1'
          loading={pending}
          disabled={wrong.length > 0 || pending}
          onClick={edits.submit}
        >
          {pending ? 'Saving…' : batchSize > 0 ? `Save ${plural(batchSize, 'price')}` : 'Save'}
        </Button>
      </div>
    </div>
  );
}
