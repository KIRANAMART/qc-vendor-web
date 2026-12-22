'use client';

import {
  cn,
  describedBy,
  FieldError,
  fieldIds,
  useFieldContext,
  useFieldInvalid
} from '@kiranamart/ui-web';

export interface RadioCard {
  value: string;
  label: string;
  description?: string;
}

/** One choice shown as cards with a line of help each (staff role KAN-169, delivery KAN-320). */
export function RadioCardsField({
  label,
  options,
  disabled,
  className = 'sm:grid-cols-2'
}: {
  label: string;
  options: readonly RadioCard[];
  disabled?: boolean;
  /** Grid columns from sm up. */
  className?: string;
}) {
  const field = useFieldContext<string>();
  const isInvalid = useFieldInvalid();
  const ids = fieldIds(field.name);
  return (
    <fieldset
      className='flex flex-col gap-2'
      aria-invalid={isInvalid || undefined}
      aria-describedby={describedBy(field.name, false, isInvalid)}
    >
      <legend className='mb-2 text-sm font-medium'>{label}</legend>
      <div role='radiogroup' aria-label={label} className={cn('grid gap-2', className)}>
        {options.map((option) => {
          const checked = field.state.value === option.value;
          const id = `${field.name}-${option.value}`;
          return (
            <div
              key={option.value}
              className={cn(
                'relative flex items-start gap-3 rounded-lg border p-3 text-sm transition-colors',
                checked ? 'border-primary bg-primary/10' : 'border-input hover:bg-muted',
                isInvalid && !checked && 'border-destructive',
                disabled && 'opacity-60'
              )}
            >
              <input
                id={id}
                type='radio'
                name={field.name}
                value={option.value}
                checked={checked}
                disabled={disabled}
                onChange={() => field.handleChange(option.value)}
                onBlur={field.handleBlur}
                className='accent-primary relative z-10 mt-0.5 size-4 shrink-0'
              />
              {/* The label covers the whole card (after:inset-0), so a click anywhere picks it. */}
              <label
                htmlFor={id}
                className='flex cursor-pointer flex-col after:absolute after:inset-0'
              >
                <span className='font-semibold'>{option.label}</span>
                {option.description && (
                  <span className='text-muted-foreground'>{option.description}</span>
                )}
              </label>
            </div>
          );
        })}
      </div>
      {isInvalid && (
        <FieldError
          id={ids.error}
          errors={field.state.meta.errors as Array<{ message?: string } | undefined>}
        />
      )}
    </fieldset>
  );
}
