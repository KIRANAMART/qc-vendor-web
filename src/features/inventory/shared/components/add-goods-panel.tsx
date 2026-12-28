'use client';

import { CheckRow } from '@/components/check-row';
import { FormAlert } from '@/features/auth/components/form-alert';
import type { StockItem } from '../../types';
import { useAddGoodsForm } from '../hooks/use-add-goods-form';
import { pieces, sizeOf } from '../lib/names';
import { isStopped } from '../lib/stock-state';
import { NumberField } from './number-field';
import { PanelFooter } from './panel-footer';
import { PanelItem, StockPanel, type StockPanelProps } from './stock-panel';

/** ?add=: when a delivery arrives nobody has to do sums. */
export function AddGoodsPanel({ place, ...panel }: StockPanelProps) {
  return (
    <StockPanel
      title='Add new goods'
      description='Adds pieces to the number on the shelf.'
      {...panel}
    >
      {(item) =>
        isStopped(item) ? (
          <p className='p-4 text-sm'>
            We took this product off sale, so its stock can&apos;t be changed.
          </p>
        ) : (
          <AddGoodsForm item={item} place={place} onClose={panel.onClose} />
        )
      }
    </StockPanel>
  );
}

function AddGoodsForm({
  item,
  place,
  onClose
}: {
  item: StockItem;
  place?: string;
  onClose: () => void;
}) {
  const form = useAddGoodsForm(item, onClose);
  return (
    <form
      noValidate
      aria-label='Add new goods'
      className='flex min-h-0 flex-1 flex-col'
      onSubmit={(event) => {
        event.preventDefault();
        void form.submit();
      }}
    >
      <div className='flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4 text-sm'>
        <PanelItem item={item} place={place} />
        {form.failure && <FormAlert>{form.failure}</FormAlert>}
        <NumberField
          label='How many came in'
          help={`Pieces of ${sizeOf(item)}`}
          value={form.text}
          problem={form.problem}
          disabled={form.pending}
          onChange={form.setText}
        />
        {form.total !== null && (
          <p role='status' className='bg-muted flex justify-between gap-3 rounded-lg border p-3'>
            <span>
              {pieces(item.on_hand ?? 0)} on the shelf + {pieces(form.added ?? 0)} new
            </span>
            <strong className='tabular-nums'>{pieces(form.total)}</strong>
          </p>
        )}
        {form.soldOut && (
          <CheckRow
            label='Sell it again now'
            hint='It is marked as sold out'
            checked={form.sellAgain}
            disabled={form.pending}
            onChange={form.setSellAgain}
          />
        )}
        <p className='text-muted-foreground'>
          This adds to the number on the shelf. If you counted everything, type the new total in the
          list instead.
        </p>
      </div>
      <PanelFooter label='Add goods' pending={form.pending} onCancel={onClose} />
    </form>
  );
}
