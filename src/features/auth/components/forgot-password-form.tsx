'use client';

import { Button, useAppForm } from '@kiranamart/ui-web';
import Link from 'next/link';
import { useState } from 'react';
import { isAuthApiError } from '../api/auth-api-error';
import { useForgotPassword } from '../api/use-forgot-password';
import { formatSeconds, useCountdown } from '../hooks/use-countdown';
import { forgotPasswordSchema } from '../schemas/forgot-password';
import { maskIdentifier } from '../schemas/identifier';
import { AuthHeading } from './auth-heading';
import { genericError, minutesText } from './error-text';
import { FormAlert } from './form-alert';

const RESEND_AFTER_MS = 60_000;

function BackToSignIn() {
  return (
    <Link
      href='/login'
      className='text-primary self-center text-sm font-medium underline-offset-4 hover:underline'
    >
      Back to sign in
    </Link>
  );
}

/**
 * IAM-W6.1 Forgot password: mobile or email -> "Check your phone". The same screen shows whether
 * or not an account exists (no leak). Link by SMS (and email if saved), 30 min, 3 per hour.
 */
export function ForgotPasswordForm() {
  const forgot = useForgotPassword();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const resendLeft = useCountdown(resendAt);

  async function send(identifier: string) {
    setError(null);
    try {
      await forgot.mutateAsync(identifier);
      setSentTo(identifier);
      setResendAt(Date.now() + RESEND_AFTER_MS);
    } catch (err) {
      if (isAuthApiError(err) && err.code === 'RATE_LIMITED') {
        return setError(
          `Too many reset links asked for. Try again in ${minutesText(err.retryAfter ?? 3600)}.`
        );
      }
      setError(genericError('send the link', err));
    }
  }

  const form = useAppForm({
    defaultValues: { identifier: '' },
    validators: { onSubmit: forgotPasswordSchema },
    onSubmit: async ({ value }) => send(forgotPasswordSchema.parse(value).identifier)
  });

  if (sentTo) {
    return (
      <div className='flex flex-col gap-5'>
        <AuthHeading title='Check your phone'>
          If an account exists for {maskIdentifier(sentTo)}, we sent a reset link by SMS (and email
          if saved). It works for 30 minutes.
        </AuthHeading>
        {error ? (
          <FormAlert>{error}</FormAlert>
        ) : (
          <FormAlert tone='success'>
            Reset link sent.{' '}
            {resendLeft > 0 ? `Didn't get it? Resend in ${formatSeconds(resendLeft)}.` : null}
          </FormAlert>
        )}
        {resendLeft === 0 && (
          <Button
            type='button'
            variant='outline'
            size='lg'
            className='h-11 w-full'
            loading={forgot.isPending}
            onClick={() => void send(sentTo)}
          >
            Resend link
          </Button>
        )}
        <BackToSignIn />
      </div>
    );
  }

  return (
    <form
      noValidate
      className='flex flex-col gap-5'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <AuthHeading title='Reset your password'>
        Enter your mobile number or email. We will send a reset link.
      </AuthHeading>
      {error && <FormAlert>{error}</FormAlert>}
      <form.AppField
        name='identifier'
        children={(f) => (
          <f.TextField
            label='Mobile or email'
            autoComplete='username'
            placeholder='98XXXXXXXX or name@store.in'
            autoFocus
          />
        )}
      />
      <form.AppForm>
        <form.SubmitButton size='lg' className='h-11 w-full'>
          <form.Subscribe selector={(s) => s.isSubmitting}>
            {(submitting) => (submitting ? 'Sending…' : 'Send reset link')}
          </form.Subscribe>
        </form.SubmitButton>
      </form.AppForm>
      <BackToSignIn />
    </form>
  );
}
