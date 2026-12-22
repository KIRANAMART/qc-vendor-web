'use client';

import {
  Checkbox,
  FieldError,
  Label,
  fieldIds,
  useFieldContext,
  useFieldInvalid
} from '@kiranamart/ui-web';
import { Switch } from '@/components/switch';
import { CLOSING_TIMES, OPENING_TIMES, type DayValue } from '../lib/week';
import { TimeSelect } from './time-select';

/** One weekday: open or not, from and to, or 24 hours. */
export function DayRow({ weekday, disabled }: { weekday: string; disabled: boolean }) {
  const field = useFieldContext<DayValue>();
  const isInvalid = useFieldInvalid();
  const day = field.state.value;
  const errorId = isInvalid ? fieldIds(field.name).error : undefined;
  const change = (part: Partial<DayValue>) => field.handleChange({ ...day, ...part });
  const allDayId = `${weekday}-all-day`;
  return (
    <div role='group' aria-label={weekday} className='flex flex-col gap-1.5 py-2.5'>
      <div className='grid min-h-9 grid-cols-[1fr_3.25rem] items-center gap-x-3 gap-y-2 md:grid-cols-[5.5rem_auto_1fr_auto]'>
        <span className='font-medium'>{weekday}</span>
        <Switch
          checked={day.open}
          label={`${weekday} open`}
          onChange={(open) => change({ open })}
        />
        <div className='flex items-center gap-2'>
          {day.open && !day.all_day ? (
            <>
              <TimeSelect
                label={`${weekday} opens`}
                placeholder='From'
                times={OPENING_TIMES}
                value={day.opens_at}
                invalid={isInvalid}
                describedBy={errorId}
                onChange={(opens_at) => change({ opens_at })}
              />
              to
              <TimeSelect
                label={`${weekday} closes`}
                placeholder='To'
                times={CLOSING_TIMES}
                value={day.closes_at}
                invalid={isInvalid}
                describedBy={errorId}
                onChange={(closes_at) => change({ closes_at })}
              />
            </>
          ) : (
            <span className='text-muted-foreground'>
              {day.open ? 'Open 24 hours' : 'Closed all day'}
            </span>
          )}
        </div>
        {day.open && (
          <div className='flex items-center gap-2'>
            <Checkbox
              id={allDayId}
              checked={day.all_day}
              // Not a real input, so a disabled fieldset around it changes nothing.
              disabled={disabled}
              aria-label={`${weekday} 24 hours`}
              onCheckedChange={(ticked) => change({ all_day: ticked === true })}
            />
            <Label htmlFor={allDayId} className='font-normal'>
              24 h
            </Label>
          </div>
        )}
      </div>
      {isInvalid && (
        <FieldError
          id={errorId}
          errors={field.state.meta.errors as Array<{ message?: string } | undefined>}
        />
      )}
    </div>
  );
}
