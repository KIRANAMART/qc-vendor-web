import { StepperNav, cn } from '@kiranamart/ui-web';

const STEPS = [
  { id: 'upload', title: 'Upload' },
  { id: 'check', title: 'Check' },
  { id: 'save', title: 'Save' }
];

/** 4 = everything is done. The number of steps never changes, so a phone gets a bar. */
export function SaveStepper({ step }: { step: 1 | 2 | 3 | 4 }) {
  const shown = Math.min(step, STEPS.length);
  return (
    <>
      <StepperNav
        className='hidden md:block'
        steps={STEPS}
        stateOf={(id) => {
          const own = STEPS.findIndex((one) => one.id === id) + 1;
          if (own < step) return 'complete';
          return own === step ? 'current' : 'pending';
        }}
      />
      <div className='flex flex-col gap-1.5 md:hidden'>
        <span className='text-muted-foreground text-sm'>
          Step {shown} of {STEPS.length}: {STEPS[shown - 1]!.title}
        </span>
        <div aria-hidden='true' className='flex gap-1'>
          {STEPS.map(({ id }, i) => (
            <span
              key={id}
              className={cn('h-1.5 flex-1 rounded-full', i < shown ? 'bg-primary' : 'bg-border')}
            />
          ))}
        </div>
      </div>
    </>
  );
}
