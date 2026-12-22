'use client';

import { Checkbox, Label, useAppForm } from '@kiranamart/ui-web';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { isAuthApiError } from '../api/auth-api-error';
import { useLogin } from '../api/use-login';
import { formatClock, useCountdown } from '../hooks/use-countdown';
import { loginSchema, type LoginInput } from '../schemas/login';
import { AuthHeading } from './auth-heading';
import { genericError, minutesText } from './error-text';
import { FormAlert } from './form-alert';
import type { Notice } from './login-notice';
import { PasswordField } from './password-field';

/**
 * IAM-W6.1 Sign in: mobile or email + password, Remember me (30 days). One generic message for
 * a wrong login (never says which field), lock after 5 wrong tries, paused store, deactivated
 * staff. Owner/Manager land on Overview, Packer on Orders, or on ?next= when given.
 */
export function LoginForm({ next, notice }: { next: string | null; notice: Notice | null }) {
  const router = useRouter();
  const login = useLogin();
  const [problem, setProblem] = useState<Notice | null>(null);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const lockLeft = useCountdown(lockedUntil);
  const locked = lockLeft > 0;

  const form = useAppForm({
    defaultValues: { identifier: '', password: '', remember: false } as LoginInput,
    validators: { onSubmit: loginSchema },
    onSubmit: async ({ value }) => {
      setProblem(null);
      try {
        const { home } = await login.mutateAsync(loginSchema.parse(value));
        router.replace(next ?? home);
        router.refresh();
        return;
      } catch (err) {
        form.setFieldValue('password', '');
        document.getElementById('password')?.focus();
        if (!isAuthApiError(err))
          return setProblem({ tone: 'error', text: genericError('sign you in', err) });
        switch (err.code) {
          case 'INVALID_CREDENTIALS':
          case 'VALIDATION_FAILED':
            return setProblem({
              tone: 'error',
              text: 'Mobile/email or password is wrong. 5 wrong tries lock sign-in for 15 minutes.'
            });
          case 'ACCOUNT_LOCKED': {
            const until = Date.now() + (err.retryAfter ?? 900) * 1000;
            setLockedUntil(until);
            return setProblem({
              tone: 'warning',
              text: (
                <>
                  Too many wrong tries. Sign-in is locked for {minutesText(err.retryAfter ?? 900)}{' '}
                  (until {formatClock(new Date(until))}).{' '}
                  <Link
                    href='/forgot-password'
                    className='font-semibold underline underline-offset-4'
                  >
                    Reset your password
                  </Link>{' '}
                  to get in now.
                </>
              )
            });
          }
          case 'RATE_LIMITED':
            setLockedUntil(Date.now() + (err.retryAfter ?? 60) * 1000);
            return setProblem({
              tone: 'warning',
              text: `Too many attempts. Try again in ${minutesText(err.retryAfter ?? 60)}.`
            });
          case 'ACCOUNT_DISABLED':
            return setProblem({
              tone: 'error',
              text: "Can't sign in with this account. Ask your store owner."
            });
          case 'VENDOR_SUSPENDED':
            return setProblem({
              tone: 'error',
              text: 'This store account is paused. Contact KiranaMart partner support.'
            });
          default:
            return setProblem({ tone: 'error', text: genericError('sign you in', err) });
        }
      }
    }
  });

  const banner = problem ?? notice;

  return (
    <form
      noValidate
      className='flex flex-col gap-5'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <AuthHeading title='Sign in to your store'>
        Use the mobile number or email your store owner registered.
      </AuthHeading>
      {banner && <FormAlert tone={banner.tone}>{banner.text}</FormAlert>}

      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(submitting) => (
          <fieldset disabled={submitting} className='flex flex-col gap-5'>
            <form.AppField
              name='identifier'
              children={(f) => (
                <f.TextField
                  label='Mobile or email'
                  autoComplete='username'
                  inputMode='email'
                  placeholder='98XXXXXXXX or name@store.in'
                  autoFocus
                />
              )}
            />
            <div className='flex flex-col gap-1'>
              <form.AppField
                name='password'
                children={() => (
                  <PasswordField
                    label='Password'
                    autoComplete='current-password'
                    placeholder='Your password'
                  />
                )}
              />
              <Link
                href='/forgot-password'
                className='text-primary self-end text-sm font-medium underline-offset-4 hover:underline'
              >
                Forgot password?
              </Link>
            </div>
            <form.Field
              name='remember'
              children={(field) => (
                <div className='flex items-center gap-2'>
                  <Checkbox
                    id='remember'
                    checked={field.state.value}
                    onCheckedChange={(checked) => field.handleChange(checked === true)}
                  />
                  <Label htmlFor='remember' className='font-normal'>
                    Remember me on this device (30 days)
                  </Label>
                </div>
              )}
            />
          </fieldset>
        )}
      </form.Subscribe>

      <form.AppForm>
        <form.SubmitButton size='lg' className='h-11 w-full' disabled={locked}>
          <form.Subscribe selector={(s) => s.isSubmitting}>
            {(submitting) => (submitting ? 'Signing in…' : 'Sign in')}
          </form.Subscribe>
        </form.SubmitButton>
      </form.AppForm>

      <p className='text-muted-foreground text-center text-sm'>
        New store?{' '}
        <Link
          href='/register'
          className='text-primary font-medium underline-offset-4 hover:underline'
        >
          Register your shop
        </Link>
      </p>
    </form>
  );
}
