'use client';

import { Checkbox, Label, cn } from '@kiranamart/ui-web';
import { useId, type ReactNode } from 'react';

/** A tick with its text; the whole row is the label, so it is easy to hit with a thumb. */
export function CheckRow({
  checked,
  onChange,
  label,
  hint,
  end,
  disabled,
  invalid,
  className
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  hint?: ReactNode;
  /** Right end of the row, e.g. a price or a badge. */
  end?: ReactNode;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn('flex min-h-11 items-center gap-3 py-2', className)}>
      <Checkbox
        id={id}
        checked={checked}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onCheckedChange={(on) => onChange(on === true)}
      />
      <span className='flex min-w-0 flex-1 flex-col'>
        <Label htmlFor={id} className={cn(disabled && 'text-muted-foreground')}>
          {label}
        </Label>
        {hint && (
          <span id={`${id}-hint`} className='text-muted-foreground text-xs'>
            {hint}
          </span>
        )}
      </span>
      {end && <span className='text-sm whitespace-nowrap'>{end}</span>}
    </div>
  );
}
