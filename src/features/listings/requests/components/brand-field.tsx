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
import { useEffect, useState } from 'react';
import { useBrands } from '../../shared/api/use-brands';
import { Combobox } from '../../shared/components/combobox';

const MIN_LETTERS = 2;
const WAIT_MS = 300;

/** Our brands while typing. A brand we don't know is fine: our staff add it. */
export function BrandField({ disabled }: { disabled: boolean }) {
  const field = useFieldContext<string>();
  const isInvalid = useFieldInvalid();
  const ids = fieldIds(field.name);
  const text = field.state.value;
  const [search, setSearch] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), WAIT_MS);
    return () => clearTimeout(timer);
  }, [text]);
  const long = search.length >= MIN_LETTERS && text.trim().length >= MIN_LETTERS;
  const brands = useBrands(search, long && !disabled);
  // A brand that is typed in full needs no suggestion.
  const options = long
    ? (brands.data ?? []).filter(({ name }) => name.toLowerCase() !== text.trim().toLowerCase())
    : [];
  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name}>Brand</FieldLabel>
      <Combobox
        id={field.name}
        text={text}
        placeholder={disabled ? 'No brand' : 'As printed on the pack'}
        maxLength={60}
        disabled={disabled}
        options={options.map(({ id, name }) => ({ id, label: name }))}
        invalid={isInvalid}
        describedBy={describedBy(field.name, true, isInvalid)}
        onText={field.handleChange}
        onPick={({ label }) => field.handleChange(label)}
        onBlur={field.handleBlur}
      />
      <FieldDescription id={ids.description}>
        We suggest brands while you type. A new one is fine too.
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
