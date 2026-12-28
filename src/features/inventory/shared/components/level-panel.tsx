'use client';

import { FormAlert } from '@/features/auth/components/form-alert';
import type { StockItem } from '../../types';
import { useLevelForm } from '../hooks/use-level-form';
import { NumberField } from './number-field';
import { PanelFooter } from './panel-footer';
import { RadioRow } from './radio-row';
import { PanelItem, StockPanel, type StockPanelProps } from './stock-panel';

interface Props extends StockPanelProps {
  /** The vendor has several locations. */
  canPickPlace: boolean;
}

/** ?level=: one number per product and location. */
export function LevelPanel({ place, canPickPlace, ...panel }: Props) {
  return (
    <StockPanel
      title='Low stock level'
      description='When this product shows under Low stock.'
      {...panel}
    >
      {(item) => (
        <LevelForm item={item} place={place} canPickPlace={canPickPlace} onClose={panel.onClose} />
      )}
    </StockPanel>
  );
}

function LevelForm({
  item,
  place,
  canPickPlace,
  onClose
}: Pick<Props, 'place' | 'canPickPlace' | 'onClose'> & { item: StockItem }) {
  const form = useLevelForm(item, onClose);
  return (
    <form
      noValidate
      aria-label='Low stock level'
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
          label='Low when'
          help={
            typeof form.value === 'number'
              ? `Shows under Low stock when ${form.value} or fewer are left to sell`
              : 'Pieces left to sell'
          }
          value={form.text}
          problem={form.problem}
          disabled={form.pending}
          onChange={form.setText}
        />
        <p className='text-muted-foreground'>
          Empty means: no warning. The product still shows as out of stock when nothing is left.
        </p>
        {canPickPlace && (
          <fieldset className='flex flex-col gap-2' disabled={form.pending}>
            <legend className='mb-2 font-medium'>Where</legend>
            <RadioRow
              name='where'
              label='This location only'
              hint={place}
              checked={!form.everywhere}
              onPick={() => form.setEverywhere(false)}
            />
            <RadioRow
              name='where'
              label='All my locations'
              hint='Where you sell this product'
              checked={form.everywhere}
              onPick={() => form.setEverywhere(true)}
            />
          </fieldset>
        )}
      </div>
      <PanelFooter
        label='Save level'
        pending={form.pending}
        disabled={form.problem !== undefined}
        onCancel={onClose}
      />
    </form>
  );
}
