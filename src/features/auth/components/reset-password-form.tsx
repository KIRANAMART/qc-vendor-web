'use client';

import { buttonVariants, useAppForm } from '@kiranamart/ui-web';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { isAuthApiError } from '../api/auth-api-error';
import { useResetPassword } from '../api/use-reset-password';
import { resetPasswordFormSchema, type ResetPasswordFormValues } from '../schemas/reset-password';
import { AuthHeading } from './auth-heading';
import { genericError } from './error-text';
import { FormAlert } from './form-alert';
import { PasswordChecklist } from './password-checklist';
import { PasswordField } from './password-field';

/**
 * IAM-W6.1 Set a new password, from the forgot-password link (30 min) or the invite link
 * ("Set your password", 48 h). Live rules checklist; success goes back to sign in with a banner.
 */
export function ResetPasswordForm({ token, mode }: { token: string; mode: 'reset' | 'invite' }) {
  const router = useRouter();
  const reset = useResetPassword();
  const [invalid, setInvalid] = useState(token === '');
  const [error, setError] = useState<string | null>(null);

  const form = useAppForm({
    defaultValues: { password: '', confirm: '' } as ResetPasswordFormValues,
    validators: { onSubmit: resetPasswordFormSchema },
    onSubmit: async ({ value }) => {
      setError(null);
      try {
        await reset.mutateAsync({ token, password: value.password });
      } catch (err) {
        if (isAuthApiError(err) && err.code === 'RESET_TOKEN_INVALID') return setInvalid(true);
        if (isAuthApiError(err) && err.code === 'VALIDATION_FAILED') {
          return setError(err.fields.password ?? err.message);
        }
        return setError(genericError('save the password', err));
      }
      router.replace(mode === 'invite' ? '/login?reset=invite' : '/login?reset=1');
    }
  });

  if (invalid) {
    return (
      <div className='flex flex-col gap-5'>
        <AuthHeading title='This link has expired'>
          {mode === 'invite'
            ? 'Invite links work once and for 48 hours. Ask for a new one below or ask your store owner.'
            : 'Reset links work once and for 30 minutes. Ask for a new one.'}
        </AuthHeading>
        <FormAlert>Link expired or already used.</FormAlert>
        <Link
          href='/forgot-password'
          className={buttonVariants({ size: 'lg', className: 'h-11 w-full' })}
        >
          Send a new link
        </Link>
        <Link
          href='/login'
          className='text-primary self-center text-sm font-medium underline-offset-4 hover:underline'
        >
          Back to sign in
        </Link>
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
      <AuthHeading title={mode === 'invite' ? 'Set your password' : 'Set a new password'}>
        {mode === 'invite'
          ? 'Choose a password for your store login.'
          : 'Other devices are signed out once you save.'}
      </AuthHeading>
      {error && <FormAlert>{error}</FormAlert>}
      <div className='flex flex-col gap-2'>
        <form.AppField
          name='password'
          children={() => (
            <PasswordField
              label='New password'
              autoComplete='new-password'
              placeholder='At least 10 characters'
            />
          )}
        />
        <form.Subscribe selector={(s) => s.values.password}>
          {(password) => <PasswordChecklist password={password} />}
        </form.Subscribe>
      </div>
      <form.AppField
        name='confirm'
        validators={{
          onBlur: ({ value, fieldApi }) =>
            value && value !== fieldApi.form.getFieldValue('password')
              ? { message: 'Passwords do not match' }
              : undefined
        }}
        children={() => (
          <PasswordField
            label='Confirm password'
            autoComplete='new-password'
            placeholder='Type it again'
          />
        )}
      />
      <form.AppForm>
        <form.SubmitButton size='lg' className='h-11 w-full'>
          <form.Subscribe selector={(s) => s.isSubmitting}>
            {(submitting) => (submitting ? 'Saving…' : 'Save password')}
          </form.Subscribe>
        </form.SubmitButton>
      </form.AppForm>
    </form>
  );
}
