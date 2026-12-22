import { STEPS } from '../config/steps';
import { stepPath } from '../lib/paths';
import { summaryRows } from '../lib/summary';
import type { OwnApplication, SaveStep } from '../types';
import { SummaryCard } from './summary-card';

/** Everything that was filled in, one card per step. Used by the review step and the status page. */
export function ApplicationSummary({
  application,
  editable = false,
  problems = []
}: {
  application: OwnApplication;
  editable?: boolean;
  /** Steps with something missing. */
  problems?: SaveStep[];
}) {
  const rows = summaryRows(application);
  const card = (step: SaveStep) => (
    <SummaryCard
      title={STEPS.find((s) => s.id === step)?.title ?? step}
      rows={rows[step]}
      editPath={editable ? stepPath(step) : undefined}
      hasProblem={problems.includes(step)}
    />
  );
  return (
    <div className='grid items-start gap-4 md:grid-cols-2'>
      <div className='flex min-w-0 flex-col gap-4'>
        {card('business')}
        {card('owner')}
      </div>
      <div className='flex min-w-0 flex-col gap-4'>
        {card('documents')}
        {card('bank')}
      </div>
    </div>
  );
}
