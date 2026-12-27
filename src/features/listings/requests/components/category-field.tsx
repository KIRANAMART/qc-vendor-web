'use client';

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  describedBy,
  fieldIds,
  useFieldContext,
  useFieldInvalid
} from '@kiranamart/ui-web';
import { useState } from 'react';
import { Combobox } from '../../shared/components/combobox';
import type { ShopCategory } from '../../types';

const pathOf = ({ path }: ShopCategory) => path.join(' / ');

/** Search in the ends of the branches this shop may sell in. The value is the category id. */
export function CategoryField({ categories }: { categories: ShopCategory[] }) {
  const field = useFieldContext<string>();
  const isInvalid = useFieldInvalid();
  const ids = fieldIds(field.name);
  const picked = categories.find(({ id }) => id === field.state.value);
  // Null: nothing typed since the last pick.
  const [typed, setTyped] = useState<string | null>(null);
  const words = (typed ?? '').toLowerCase().split(/[\s/]+/);
  const options = categories
    .filter((category) => category.holds_products)
    .filter((category) => words.every((word) => pathOf(category).toLowerCase().includes(word)));
  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name}>Category</FieldLabel>
      <Combobox
        id={field.name}
        text={typed ?? (picked ? pathOf(picked) : '')}
        placeholder='Pick a category'
        options={options.map((category) => ({
          id: category.id,
          label: category.name,
          hint: category.path.slice(0, -1).join(' / ')
        }))}
        none='No category with this name. Try another word'
        invalid={isInvalid}
        describedBy={describedBy(field.name, true, isInvalid)}
        onText={(text) => {
          setTyped(text);
          field.handleChange('');
        }}
        onPick={({ id }) => {
          setTyped(null);
          field.handleChange(id);
        }}
        onBlur={field.handleBlur}
      />
      <FieldDescription id={ids.description}>
        Only what you are registered to sell. Pick the closest, we may change it.
      </FieldDescription>
      {isInvalid && (
        <FieldError
          id={ids.error}
          errors={field.state.meta.errors as Array<{ message?: string } | undefined>}
        />
      )}
    </Field>
  );
}
