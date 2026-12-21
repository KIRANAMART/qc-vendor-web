'use client';

import {
  cn,
  describedBy,
  FieldError,
  fieldIds,
  useFieldContext,
  useFieldInvalid
} from '@kiranamart/ui-web';
import { ROLE_LABELS } from '../lib/format';
import type { AssignableRole } from '../types';

const ROLE_OPTIONS: { value: AssignableRole; description: string }[] = [
  { value: 'manager', description: 'Orders and inventory, sees the staff list' },
  { value: 'packer', description: 'Picks and packs orders only' }
];

/** Role as radio cards (IAM-W6.3). Owner is never offered; it can be read-only (owner/self). */
export function RolePickerField({ disabled }: { disabled?: boolean }) {
  const field = useFieldContext<string>();
  const isInvalid = useFieldInvalid();
  const ids = fieldIds(field.name);
  return (
    <fieldset
      className='flex flex-col gap-2'
      aria-invalid={isInvalid || undefined}
      aria-describedby={describedBy(field.name, false, isInvalid)}
    >
      <legend className='mb-2 text-sm font-medium'>Role</legend>
      <div role='radiogroup' aria-label='Role' className='grid gap-2 sm:grid-cols-2'>
        {ROLE_OPTIONS.map((option) => {
          const checked = field.state.value === option.value;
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
                id={`role-${option.value}`}
                type='radio'
                name={field.name}
                value={option.value}
                checked={checked}
                disabled={disabled}
                onChange={() => field.handleChange(option.value)}
                onBlur={field.handleBlur}
                className='accent-primary relative z-10 mt-0.5 size-4'
              />
              {/* The label covers the whole card (after:inset-0), so a click anywhere picks it. */}
              <label
                htmlFor={`role-${option.value}`}
                className='flex cursor-pointer flex-col after:absolute after:inset-0'
              >
                <span className='font-semibold'>{ROLE_LABELS[option.value]}</span>
                <span className='text-muted-foreground'>{option.description}</span>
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
