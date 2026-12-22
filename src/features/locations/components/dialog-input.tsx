import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Input,
  describedBy,
  fieldIds
} from '@kiranamart/ui-web';
import type { ComponentProps } from 'react';

/** Labelled input with its error, for a small dialog without a form library. */
export function DialogInput({
  id,
  label,
  description,
  error,
  onValue,
  ...input
}: {
  id: string;
  label: string;
  description?: string;
  error?: string;
  onValue: (value: string) => void;
} & Omit<ComponentProps<typeof Input>, 'id' | 'onChange'>) {
  const ids = fieldIds(id);
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        autoComplete='off'
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, Boolean(description), Boolean(error))}
        onChange={(event) => onValue(event.target.value)}
        {...input}
      />
      {description && <FieldDescription id={ids.description}>{description}</FieldDescription>}
      {error && <FieldError id={ids.error} errors={[{ message: error }]} />}
    </Field>
  );
}
