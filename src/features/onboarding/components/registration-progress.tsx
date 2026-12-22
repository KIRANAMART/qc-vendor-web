'use client';

import { StepperNav, cn } from '@kiranamart/ui-web';
import { STEPS, stepIndex, type StepId } from '../config/steps';
import { stepStateOf } from '../lib/progress';
import type { OwnApplication } from '../types';

/** The five steps: the design system stepper on desktop, "Step 2 of 5" with a bar on phones. */
export function RegistrationProgress({
  application,
  current,
  onOpen
}: {
  application: Pick<OwnApplication, 'next_step'>;
  current: StepId;
  /** Opens a finished step. Without it the steps are only shown. */
  onOpen?: (step: StepId) => void;
}) {
  const index = stepIndex(current);
  return (
    <>
      <StepperNav
        className='hidden md:block'
        steps={STEPS}
        stateOf={(id) => stepStateOf(application, id as StepId, current)}
        onStepSelect={onOpen && ((id) => onOpen(id as StepId))}
      />
      <div className='flex flex-col gap-1.5 md:hidden'>
        <span className='text-muted-foreground text-sm'>
          Step {index + 1} of {STEPS.length}
        </span>
        <div aria-hidden='true' className='flex gap-1'>
          {STEPS.map((step, i) => (
            <span
              key={step.id}
              className={cn('h-1.5 flex-1 rounded-full', i <= index ? 'bg-primary' : 'bg-border')}
            />
          ))}
        </div>
      </div>
    </>
  );
}
