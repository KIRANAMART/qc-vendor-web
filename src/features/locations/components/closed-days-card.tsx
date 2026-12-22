'use client';

import { Button, FieldError, fieldIds, useFieldContext, useFieldInvalid } from '@kiranamart/ui-web';
import { useState } from 'react';
import { TitledCard } from '@/components/titled-card';
import type { ClosedDays } from '@/lib/opening-hours/calendar';
import { MAX_PLANNED } from '../lib/closed-days';
import { ClosedDaysDialog } from './closed-days-dialog';
import { ClosedDaysList } from './closed-days-list';

/** Festivals and days off. Part of the form: saved together with the rest. */
export function ClosedDaysCard() {
  const field = useFieldContext<ClosedDays[]>();
  const isInvalid = useFieldInvalid();
  const [adding, setAdding] = useState(false);
  const closures = field.state.value;
  return (
    <TitledCard title='Closed days'>
      <div className='flex flex-col items-start gap-3'>
        <p className='text-muted-foreground'>
          Festivals and days off. Orders start again by themselves after.
        </p>
        <ClosedDaysList
          closures={closures}
          onRemove={(closure) => field.handleChange(closures.filter((c) => c !== closure))}
        />
        {isInvalid && (
          <FieldError
            id={fieldIds(field.name).error}
            errors={field.state.meta.errors as Array<{ message?: string } | undefined>}
          />
        )}
        <Button
          type='button'
          variant='outline'
          size='lg'
          disabled={closures.length >= MAX_PLANNED}
          onClick={() => setAdding(true)}
        >
          Add closed days
        </Button>
      </div>
      {adding && (
        <ClosedDaysDialog
          others={closures}
          onClose={() => setAdding(false)}
          onAdd={(closure) =>
            field.handleChange(
              [...closures, closure].toSorted((a, b) => a.starts_on.localeCompare(b.starts_on))
            )
          }
        />
      )}
    </TitledCard>
  );
}
