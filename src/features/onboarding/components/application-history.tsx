import { formatDateTime } from '../lib/format';
import { statusLabel } from '../lib/status';
import type { ApplicationEvent } from '../types';

function byWhom({ status, changes_count }: ApplicationEvent): string {
  if (status === 'submitted') return 'by you';
  if (status !== 'changes_requested') return 'by KiranaMart';
  return `by KiranaMart: ${changes_count} ${changes_count === 1 ? 'thing' : 'things'}`;
}

/** What happened to the application, newest first. */
export function ApplicationHistory({ events }: { events: ApplicationEvent[] }) {
  return (
    <ol className='flex flex-col gap-3'>
      {events.map((event) => (
        <li
          key={`${event.status}-${event.happened_at}`}
          className='flex flex-wrap items-baseline justify-between gap-x-4'
        >
          <span>
            <span className='font-medium'>{statusLabel(event)}</span>{' '}
            <span className='text-muted-foreground'>{byWhom(event)}</span>
          </span>
          <time dateTime={event.happened_at} className='text-muted-foreground'>
            {formatDateTime(event.happened_at)}
          </time>
        </li>
      ))}
    </ol>
  );
}
