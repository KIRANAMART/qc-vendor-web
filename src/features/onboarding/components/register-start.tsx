'use client';

import { Button, buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { FormAlert } from '@/features/auth/components/form-alert';
import type { OpenedApplication } from '../api/use-verify-code';
import { formatPhone } from '../lib/format';
import { resumePath } from '../lib/paths';
import { CodeForm } from './code-form';
import { KeepReady } from './keep-ready';
import { MobileForm, type SentCode } from './mobile-form';
import { PageHeading } from './page-heading';
import { RegistrationFrame } from './registration-frame';
import { WelcomeBack } from './welcome-back';

type View =
  | { name: 'mobile' }
  | { name: 'code'; sent: SentCode }
  | { name: 'vendor'; phone: string }
  | { name: 'welcome'; opened: OpenedApplication };

/** ended = away too long, saved = left with "Exit". */
export type StartReason = 'ended' | 'saved';

/**
 * /register: mobile number, SMS code, and then the first step, the step where it goes on, or the
 * status page. Only the right code tells that a number already is a vendor.
 */
export function RegisterStart({
  next,
  reason
}: {
  /** The page that asked for the number again. */
  next: string | null;
  reason: StartReason | null;
}) {
  const router = useRouter();
  const [view, setView] = useState<View>({ name: 'mobile' });

  function open(opened: OpenedApplication) {
    const { application, is_new } = opened;
    if (application.status === 'draft' && !is_new && !next) {
      return setView({ name: 'welcome', opened });
    }
    router.replace(next ?? resumePath(application));
  }

  if (view.name === 'code') {
    return (
      <RegistrationFrame width='max-w-md md:pt-16'>
        <CodeForm
          sent={view.sent}
          onChangeNumber={() => setView({ name: 'mobile' })}
          onOpened={open}
          onVendorExists={() => setView({ name: 'vendor', phone: view.sent.phone })}
        />
      </RegistrationFrame>
    );
  }
  if (view.name === 'welcome') return <WelcomeBack application={view.opened.application} />;
  if (view.name === 'vendor') {
    return (
      <RegistrationFrame width='max-w-xl md:pt-16'>
        <PageHeading title='This number is already a vendor'>
          {formatPhone(view.phone)} has a KiranaMart vendor login. One number can have one login.
        </PageHeading>
        <div className='flex flex-col gap-2 md:flex-row'>
          <Link href='/login' className={cn(buttonVariants({ size: 'lg' }), 'h-11 px-5')}>
            Sign in
          </Link>
          <Button
            variant='outline'
            size='lg'
            className='h-11 px-5'
            onClick={() => setView({ name: 'mobile' })}
          >
            Use another number
          </Button>
        </div>
      </RegistrationFrame>
    );
  }
  if (reason === 'ended') {
    return (
      <RegistrationFrame width='max-w-md md:pt-16'>
        <PageHeading title='Please confirm your number again'>
          You were away for a while, so we signed you out. Everything you saved is still here.
        </PageHeading>
        <MobileForm onSent={(sent) => setView({ name: 'code', sent })} />
      </RegistrationFrame>
    );
  }
  return (
    <RegistrationFrame width='max-w-4xl md:pt-16'>
      <div className='grid items-start gap-8 md:grid-cols-[24rem_minmax(0,1fr)] md:gap-12'>
        <div className='flex flex-col gap-4'>
          <PageHeading title='Sell on KiranaMart'>
            Register your shop in about 10 minutes. Start with your mobile number.
          </PageHeading>
          {reason === 'saved' && (
            <FormAlert tone='success'>
              Your application is saved. Use the same mobile number to open it again.
            </FormAlert>
          )}
          <MobileForm onSent={(sent) => setView({ name: 'code', sent })} />
          <p className='text-sm'>
            Already started? Use the same number to continue or see your status.
          </p>
          <p className='text-sm'>
            Already a vendor?{' '}
            <Link
              href='/login'
              className='text-primary font-medium underline-offset-4 hover:underline'
            >
              Sign in
            </Link>
          </p>
        </div>
        <KeepReady />
      </div>
    </RegistrationFrame>
  );
}
