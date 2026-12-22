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

const RANGE = { min: 0.5, max: 10, step: 0.1 };

/** Kilometres as a number and as a slider; both change the same value. */
export function RadiusField({ disabled }: { disabled: boolean }) {
  const field = useFieldContext<string>();
  const isInvalid = useFieldInvalid();
  const ids = fieldIds(field.name);
  const { value } = field.state;
  return (
    <Field data-invalid={isInvalid} data-disabled={disabled || undefined}>
      <FieldLabel htmlFor={field.name}>Deliver up to (km)</FieldLabel>
      <Input
        id={field.name}
        name={field.name}
        inputMode='decimal'
        autoComplete='off'
        placeholder='e.g. 3'
        value={value}
        disabled={disabled}
        onBlur={field.handleBlur}
        onChange={(event) => field.handleChange(event.target.value.trim().replace(',', '.'))}
        aria-invalid={isInvalid || undefined}
        aria-describedby={describedBy(field.name, true, isInvalid)}
      />
      <input
        type='range'
        aria-label='Deliver up to, slider'
        {...RANGE}
        value={Number(value) || RANGE.min}
        aria-valuetext={value ? `${value} km` : 'Not set'}
        disabled={disabled}
        onChange={(event) => field.handleChange(event.target.value)}
        className='accent-primary h-6 w-full'
      />
      <div aria-hidden='true' className='text-muted-foreground flex justify-between text-xs'>
        <span>{RANGE.min} km</span>
        <span>{RANGE.max} km</span>
      </div>
      <FieldDescription id={ids.description}>Straight line from the pin</FieldDescription>
      {isInvalid && (
        <FieldError
          id={ids.error}
          errors={field.state.meta.errors as Array<{ message?: string } | undefined>}
        />
      )}
    </Field>
  );
}
