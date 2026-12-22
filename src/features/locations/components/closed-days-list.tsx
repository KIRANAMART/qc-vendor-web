import { Button } from '@kiranamart/ui-web';
import type { ClosedDays } from '@/lib/opening-hours/calendar';
import { daysText, lengthOf } from '../lib/closed-days';

export function ClosedDaysList({
  closures,
  onRemove
}: {
  closures: ClosedDays[];
  /** Leave it out to only show them. */
  onRemove?: (closure: ClosedDays) => void;
}) {
  if (closures.length === 0) return <p className='text-muted-foreground'>None planned.</p>;
  return (
    <ul className='w-full divide-y border-y'>
      {closures.map((closure) => {
        const days = lengthOf(closure);
        return (
          <li
            key={`${closure.starts_on} ${closure.name}`}
            className='flex items-center justify-between gap-2 py-2'
          >
            <span className='flex flex-col'>
              <strong className='font-semibold wrap-anywhere'>{closure.name}</strong>
              {daysText(closure)}
              <span className='text-muted-foreground text-xs'>
                {days === 1 ? 'Closed all day' : `Closed ${days} days`}
              </span>
            </span>
            {onRemove && (
              <Button
                type='button'
                variant='link'
                aria-label={`Remove ${closure.name}`}
                onClick={() => onRemove(closure)}
              >
                Remove
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
