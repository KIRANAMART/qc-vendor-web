import { Button } from '@kiranamart/ui-web';
import { TitledCard } from '@/components/titled-card';
import type { LocationFormApi } from '../hooks/use-location-form';
import { WEEKDAYS } from '../lib/week';
import { DayRow } from './day-row';

export function HoursCard({ form, disabled }: { form: LocationFormApi; disabled: boolean }) {
  const copyMonday = () => {
    const [monday] = form.state.values.hours;
    WEEKDAYS.forEach((_, i) => {
      if (i > 0) form.setFieldValue(`hours[${i}]`, { ...monday });
    });
  };
  return (
    <TitledCard
      title='Opening hours'
      action={
        <Button type='button' variant='link' className='px-0' onClick={copyMonday}>
          Copy Monday to all days
        </Button>
      }
    >
      <div className='divide-y border-t'>
        {WEEKDAYS.map((weekday, i) => (
          <form.AppField
            key={weekday}
            name={`hours[${i}]`}
            children={() => <DayRow weekday={weekday} disabled={disabled} />}
          />
        ))}
      </div>
    </TitledCard>
  );
}
