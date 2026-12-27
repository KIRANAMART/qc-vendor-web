'use client';

import { Button, SheetFooter } from '@kiranamart/ui-web';
import { useRef } from 'react';
import { FormAlert } from '@/features/auth/components/form-alert';
import type { OwnLocation } from '@/features/locations/types';
import { focusFirstProblem } from '@/lib/focus-first-problem';
import { ProductPicture } from '../../shared/components/product-picture';
import { plural } from '../../shared/lib/names';
import type { CatalogProduct } from '../../types';
import { useAddForm } from '../hooks/use-add-form';
import { brandRuleText } from '../lib/brand-rule';
import { PlaceChoice } from './place-choice';
import { SizeChoice } from './size-choice';

/** Which sizes, and where. Makes one listing for each size and location, all in one save. */
export function AddForm({
  product,
  locations,
  dark,
  onDetails,
  onAdded,
  onClose
}: {
  product: CatalogProduct;
  locations: OwnLocation[];
  dark: boolean;
  onDetails: () => void;
  onAdded: (message: string) => void;
  onClose: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const form = useAddForm({
    product,
    locations,
    dark,
    onProblems: () => focusFirstProblem(formRef.current),
    onAdded
  });
  const { pending, gone, sizes } = form;
  const locked = pending || gone;
  return (
    <form
      ref={formRef}
      noValidate
      className='flex min-h-0 flex-1 flex-col'
      onSubmit={(event) => {
        event.preventDefault();
        void form.submit();
      }}
    >
      <div className='flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4'>
        <div className='flex items-center gap-3'>
          <ProductPicture src={product.image?.sizes?.thumb} size='lg' />
          <div className='flex flex-col items-start gap-0.5'>
            <strong className='text-base'>{product.name}</strong>
            <span className='text-muted-foreground'>
              {product.brand?.name ?? 'No brand'} · {product.category.path.at(-1)}
            </span>
            <button
              type='button'
              className='text-primary font-medium underline-offset-4 hover:underline'
              onClick={onDetails}
            >
              See all details
            </button>
          </div>
        </div>
        {gone && (
          <FormAlert tone='warning'>
            <strong>This product was just taken out of the catalog.</strong> Nothing was added.
          </FormAlert>
        )}
        {form.problem && <FormAlert>{form.problem}</FormAlert>}
        <SizeChoice
          options={form.options}
          picked={sizes}
          disabled={locked}
          error={form.sizesError}
          onChange={form.setSizes}
        />
        {dark ? (
          <FormAlert tone='info'>
            This goes to the dark stores that keep your stock. Send stock after adding it.
          </FormAlert>
        ) : (
          locations.length > 1 && (
            <PlaceChoice
              locations={locations}
              picked={form.places}
              disabled={locked}
              error={form.placesError}
              onChange={form.setPlaces}
            />
          )
        )}
        <p className='text-muted-foreground'>
          Customers see it after you set your price{dark ? '' : ' and stock'}.{' '}
          {brandRuleText(product)}
        </p>
      </div>
      <SheetFooter className='border-t'>
        {gone || form.nothingLeft ? (
          <Button type='button' variant='outline' size='lg' className='h-11' onClick={onClose}>
            Close
          </Button>
        ) : (
          <Button type='submit' size='lg' className='h-11' loading={pending}>
            {pending ? 'Adding…' : sizes.length > 0 ? `Add ${plural(sizes.length, 'size')}` : 'Add'}
          </Button>
        )}
      </SheetFooter>
    </form>
  );
}
