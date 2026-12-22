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

/** 10-digit mobile with a fixed +91 in front. The number is a login id (staff KAN-169, owner KAN-320). */
export function MobileField({
  label = 'Mobile',
  autoComplete = 'off',
  placeholder = '98XXXXXXXX',
  description,
  disabled
}: {
  label?: string;
  autoComplete?: 'off' | 'tel-national';
  placeholder?: string;
  description?: string;
  disabled?: boolean;
}) {
  const field = useFieldContext<string>();
  const isInvalid = useFieldInvalid();
  const ids = fieldIds(field.name);
  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
      <div className='flex items-center gap-2'>
        <span className='bg-muted text-muted-foreground flex h-9 items-center rounded-md border px-3 text-sm'>
          +91
        </span>
        <Input
          id={field.name}
          name={field.name}
          type='tel'
          inputMode='numeric'
          autoComplete={autoComplete}
          maxLength={11}
          placeholder={placeholder}
          value={field.state.value ?? ''}
          disabled={disabled}
          onBlur={field.handleBlur}
          onChange={(e) => field.handleChange(e.target.value)}
          aria-invalid={isInvalid || undefined}
          aria-describedby={describedBy(field.name, Boolean(description), isInvalid)}
        />
      </div>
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
