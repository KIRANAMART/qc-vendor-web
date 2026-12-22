import { formatDateTime } from '@/lib/format';
import type { OwnApplication } from '../types';
import { ApplicationHistory } from './application-history';
import { ApplicationSummary } from './application-summary';
import { NumberedSteps } from './numbered-steps';
import { StatusFrame } from './status-frame';
import { StatusHeading } from './status-heading';
import { TitledCard } from '@/components/titled-card';

/** Submitted or sent again: nothing to do, everything read only. */
export function SubmittedStatus({ application }: { application: OwnApplication }) {
  const again = application.submit_count > 1;
  return (
    <StatusFrame application={application}>
      <StatusHeading
        application={application}
        title={again ? 'Thanks, we are checking your changes' : 'We got your application'}
      >
        {again
          ? 'We only look at what you changed. You will get an SMS and email.'
          : "You don't need to do anything now. You will get an SMS and email when we decide."}
      </StatusHeading>
      <TitledCard title='What happens next'>
        <NumberedSteps
          steps={[
            {
              title: again ? 'Sent again' : 'Submitted',
              text: application.submitted_at ? formatDateTime(application.submitted_at) : '',
              state: 'done'
            },
            {
              title: 'We check your documents',
              text: 'Usually done in 3 working days',
              state: 'current'
            },
            { title: 'Decision', text: 'We send you an SMS and email', state: 'later' }
          ]}
        />
      </TitledCard>
      {again && (
        <TitledCard title='History'>
          <ApplicationHistory events={application.history} />
        </TitledCard>
      )}
      <div className='flex items-baseline justify-between'>
        <h2 className='text-lg font-semibold'>What you sent</h2>
        <span className='text-muted-foreground text-sm'>Read only</span>
      </div>
      <ApplicationSummary application={application} />
    </StatusFrame>
  );
}
