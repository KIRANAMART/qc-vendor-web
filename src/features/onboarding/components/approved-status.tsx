import { buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { FormAlert } from '@/features/auth/components/form-alert';
import { firstName, formatPhone } from '@/lib/format';
import type { OwnApplication } from '../types';
import { NumberedSteps } from './numbered-steps';
import { StatusFrame } from './status-frame';
import { StatusHeading } from './status-heading';
import { TitledCard } from '@/components/titled-card';

/** The vendor and the owner login exist now; the password comes from the link in the SMS or email. */
export function ApprovedStatus({ application }: { application: OwnApplication }) {
  const { owner, business } = application;
  const name = firstName(owner.owner_name);
  const sentTo = [formatPhone(owner.owner_phone), owner.owner_email].filter(Boolean).join(' and ');
  return (
    <StatusFrame application={application}>
      <StatusHeading
        application={application}
        title={name ? `You are approved, ${name}` : 'You are approved'}
      >
        {business.shop_name} is now a KiranaMart vendor.
      </StatusHeading>
      <FormAlert tone='success'>
        We sent a link to {sentTo} to set your password. It works for 48 hours.
      </FormAlert>
      <TitledCard title='What to do now'>
        <NumberedSteps
          steps={[
            {
              title: 'Set your password',
              text: 'Open the link in the SMS or email. Link too old? Use Forgot password on the sign-in page.'
            },
            {
              title: 'Add your shop location',
              text: 'With its opening hours and how far you deliver.'
            },
            {
              title: 'Add your products',
              text: 'You start getting orders once your products are on sale.'
            }
          ]}
        />
      </TitledCard>
      <Link href='/login' className={cn(buttonVariants({ size: 'lg' }), 'h-11 px-5 md:self-start')}>
        Go to sign in
      </Link>
    </StatusFrame>
  );
}
