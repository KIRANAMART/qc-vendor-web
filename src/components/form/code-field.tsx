'use client';

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Input,
  describedBy,
  fieldIds,
  useFieldContext,
  useFieldInvalid
} from '@kiranamart/ui-web';

/**
 * A printed number such as GSTIN, PAN, IFSC or an account number. Spaces and dashes are dropped and
 * letters become capitals while typing or pasting, then it is cut to `length`.
 */
export function CodeField({
  label,
  description,
  placeholder,
  length,
  digitsOnly = false
}: {
  label: string;
  description?: string;
  placeholder?: string;
  length: number;
  digitsOnly?: boolean;
}) {
  const field = useFieldContext<string>();
  const isInvalid = useFieldInvalid();
  const ids = fieldIds(field.name);
  const clean = (raw: string) =>
    raw
      .toUpperCase()
      .replace(digitsOnly ? /\D/g : /[^A-Z0-9]/g, '')
      .slice(0, length);
  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
      <Input
        id={field.name}
        name={field.name}
        value={field.state.value}
        inputMode={digitsOnly ? 'numeric' : 'text'}
        autoComplete='off'
        autoCapitalize='characters'
        spellCheck={false}
        placeholder={placeholder}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(clean(e.target.value))}
        aria-invalid={isInvalid || undefined}
        aria-describedby={describedBy(field.name, Boolean(description), isInvalid)}
      />
      {description && <FieldDescription id={ids.description}>{description}</FieldDescription>}
      {isInvalid && (
        <FieldError
          id={ids.error}
          errors={field.state.meta.errors as Array<{ message?: string } | undefined>}
        />
      )}
    </Field>
  );
}
