'use client';

import { FieldError } from '@kiranamart/ui-web';
import { CheckRow } from '@/components/check-row';
import { formatPaise } from '../../shared/lib/money';
import { sizeName } from '../../shared/lib/names';
import type { CatalogPackSize } from '../../types';

export interface SizeOption {
  size: CatalogPackSize;
  /** Sold everywhere already: ticked and locked. */
  locked: boolean;
  hint: string | null;
}

export function SizeChoice({
  options,
  picked,
  disabled,
  error,
  onChange
}: {
  options: SizeOption[];
  picked: string[];
  disabled: boolean;
  error: string | null;
  onChange: (picked: string[]) => void;
}) {
  return (
    <fieldset aria-describedby={error ? 'sizes-error' : undefined}>
      <legend className='mb-1 font-medium'>Which sizes do you sell?</legend>
      <div className='divide-y border-y'>
        {options.map(({ size, locked, hint }) => (
          <CheckRow
            key={size.id}
            label={sizeName(size)}
            hint={hint}
            end={size.mrp_paise !== null && `MRP ${formatPaise(size.mrp_paise)}`}
            checked={locked || picked.includes(size.id)}
            disabled={locked || disabled}
            invalid={!locked && error !== null}
            onChange={(on) =>
              onChange(on ? [...picked, size.id] : picked.filter((id) => id !== size.id))
            }
          />
        ))}
      </div>
      {error && <FieldError id='sizes-error' errors={[{ message: error }]} />}
    </fieldset>
  );
}
