import { cn } from '@kiranamart/ui-web';
import { CheckIcon } from 'lucide-react';

export interface NumberedStep {
  title: string;
  text: string;
  state?: 'done' | 'current' | 'later';
}

/** A short list of what happened and what comes next. */
export function NumberedSteps({ steps }: { steps: NumberedStep[] }) {
  return (
    <ol className='flex flex-col gap-4'>
      {steps.map(({ title, text, state = 'current' }, i) => (
        <li
          key={title}
          aria-current={steps.some((s) => s.state) && state === 'current' ? 'step' : undefined}
          className='flex gap-3'
        >
          <span
            className={cn(
              'flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold',
              state === 'done' && 'border-primary bg-primary text-primary-foreground',
              state === 'current' && 'border-primary text-primary',
              state === 'later' && 'border-border text-muted-foreground'
            )}
          >
            {state === 'done' ? (
              <CheckIcon role='img' aria-label='Done' className='size-4' />
            ) : (
              i + 1
            )}
          </span>
          <span className='flex flex-col'>
            <span className={cn('font-medium', state === 'later' && 'text-muted-foreground')}>
              {title}
            </span>
            <span className='text-muted-foreground text-sm'>{text}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
