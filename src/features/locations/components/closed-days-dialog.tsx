'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@kiranamart/ui-web';
import { useState } from 'react';
import { FieldRow } from '@/components/form/field-row';
import { FormAlert } from '@/features/auth/components/form-alert';
import { indiaDay } from '@/lib/format';
import { addDays, type ClosedDays } from '@/lib/opening-hours/calendar';
import { closedDaysProblems, MAX_DAYS_AHEAD } from '../lib/closed-days';
import { DialogInput } from './dialog-input';

/** Adds closed days to the form of the location; nothing is sent yet. */
export function ClosedDaysDialog({
  others,
  onAdd,
  onClose
}: {
  others: ClosedDays[];
  onAdd: (closure: ClosedDays) => void;
  onClose: () => void;
}) {
  const [closure, setClosure] = useState<ClosedDays>({ name: '', starts_on: '', ends_on: '' });
  const [checked, setChecked] = useState(false);
  const today = indiaDay();
  const problems = closedDaysProblems(closure, others, today);
  const shown = checked ? problems : {};
  const range = { type: 'date', min: today, max: addDays(today, MAX_DAYS_AHEAD) };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form
          noValidate
          className='flex flex-col gap-4'
          onSubmit={(event) => {
            event.preventDefault();
            // This form sits inside the location's form: its submit must not save the location.
            event.stopPropagation();
            setChecked(true);
            if (Object.keys(problems).length > 0) return;
            onAdd({ ...closure, name: closure.name.trim() });
            onClose();
          }}
        >
          <DialogHeader>
            <DialogTitle>Add closed days</DialogTitle>
            <DialogDescription>Whole days only.</DialogDescription>
          </DialogHeader>
          <DialogInput
            id='closure-name'
            label='Name'
            placeholder='e.g. Diwali'
            description={`Customers see: Closed for ${closure.name.trim() || 'Diwali'}`}
            maxLength={40}
            value={closure.name}
            error={shown.name}
            onValue={(name) => setClosure({ ...closure, name })}
          />
          <FieldRow>
            <DialogInput
              id='closure-first'
              label='First day'
              {...range}
              value={closure.starts_on}
              error={shown.starts_on}
              onValue={(starts_on) =>
                setClosure({
                  ...closure,
                  starts_on,
                  // Mostly one day: the last day follows until it is picked.
                  ends_on: closure.ends_on < starts_on ? starts_on : closure.ends_on
                })
              }
            />
            <DialogInput
              id='closure-last'
              label='Last day'
              {...range}
              value={closure.ends_on}
              error={shown.ends_on}
              onValue={(ends_on) => setClosure({ ...closure, ends_on })}
            />
          </FieldRow>
          {shown.overlap && <FormAlert>{shown.overlap}</FormAlert>}
          <DialogFooter>
            <Button type='button' variant='outline' onClick={onClose}>
              Cancel
            </Button>
            <Button type='submit'>Add</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
