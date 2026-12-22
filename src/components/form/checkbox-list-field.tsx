'use client';

import {
  Checkbox,
  FieldError,
  Label,
  cn,
  describedBy,
  fieldIds,
  useFieldContext,
  useFieldInvalid
} from '@kiranamart/ui-web';

/** Several choices from a short list; the value is the list of ticked ones. */
export function CheckboxListField({
  label,
  options,
  className
}: {
  label: string;
  options: readonly { value: string; label: string }[];
  className?: string;
}) {
  const field = useFieldContext<string[]>();
  const isInvalid = useFieldInvalid();
  const ids = fieldIds(field.name);
  const value = field.state.value;
  return (
    <fieldset
      className='flex flex-col gap-2'
      aria-describedby={describedBy(field.name, false, isInvalid)}
    >
      <legend className='mb-2 text-sm font-medium'>{label}</legend>
      <div className={cn('flex flex-col gap-3 md:flex-row md:flex-wrap md:gap-x-6', className)}>
        {options.map((option) => {
          const id = `${field.name}-${option.value}`;
          return (
            <div key={option.value} className='flex items-center gap-2'>
              <Checkbox
                id={id}
                checked={value.includes(option.value)}
                aria-invalid={isInvalid || undefined}
                onCheckedChange={(ticked) =>
                  field.handleChange(
                    ticked === true
                      ? [...value, option.value]
                      : value.filter((v) => v !== option.value)
                  )
                }
              />
              <Label htmlFor={id} className='font-normal'>
                {option.label}
              </Label>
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
