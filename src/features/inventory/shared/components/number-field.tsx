import { Field, FieldDescription, FieldError, FieldLabel, Input } from '@kiranamart/ui-web';
import { useId } from 'react';

/** One whole number with its label, help and problem. */
export function NumberField({
  label,
  help,
  value,
  problem,
  disabled,
  onChange
}: {
  label: string;
  help: string;
  value: string;
  problem?: string;
  disabled?: boolean;
  onChange: (text: string) => void;
}) {
  const id = useId();
  return (
    <Field data-invalid={problem !== undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        inputMode='numeric'
        autoComplete='off'
        maxLength={7}
        className='h-11 tabular-nums md:h-10'
        disabled={disabled}
        value={value}
        aria-invalid={problem !== undefined || undefined}
        aria-describedby={problem ? `${id}-error` : `${id}-help`}
        onChange={(event) => onChange(event.target.value)}
      />
      <FieldDescription id={`${id}-help`}>{help}</FieldDescription>
      {problem && <FieldError id={`${id}-error`}>{problem}</FieldError>}
    </Field>
  );
}
