'use client';

import { Button, buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { STEPS, stepIndex } from '../config/steps';
import { useExit } from '../hooks/use-exit';
import { firstName } from '../lib/format';
import { resumePath } from '../lib/paths';
import type { OwnApplication } from '../types';
import { PageHeading } from './page-heading';
import { RegistrationFrame } from './registration-frame';

/** Same number, unfinished application: goes on at the first step that is not complete. */
export function WelcomeBack({ application }: { application: OwnApplication }) {
  const { exit, exiting } = useExit();
  const index = stepIndex(application.next_step ?? 'review');
  const name = firstName(application.owner.owner_name);
  const shop = application.business.shop_name;
  return (
    <RegistrationFrame width='max-w-xl md:pt-16'>
      <PageHeading title={name ? `Welcome back, ${name}` : 'Welcome back'}>
        Your application{shop ? ` for ${shop}` : ''} is saved. Next:{' '}
        <strong className='text-foreground'>
          Step {index + 1}, {STEPS[index].title}
        </strong>
        .
      </PageHeading>
      <div className='flex flex-col gap-2 md:flex-row'>
        <Link
          href={resumePath(application)}
          className={cn(buttonVariants({ size: 'lg' }), 'h-11 px-5')}
        >
          Continue
        </Link>
        <Button
          variant='outline'
          size='lg'
          className='h-11 px-5'
          loading={exiting}
          onClick={() => void exit()}
        >
          Exit
        </Button>
      </div>
    </RegistrationFrame>
  );
}
