'use client';

import { Button } from '@kiranamart/ui-web';
import { useState } from 'react';
import { FormAlert } from '@/features/auth/components/form-alert';
import { minutesText } from '@/features/auth/components/error-text';
import { formatSeconds, useCountdown } from '@/features/auth/hooks/use-countdown';
import { ApiError } from '@/lib/api/api-error';
import { useRequestCode } from '../api/use-request-code';
import { useVerifyCode, type OpenedApplication } from '../api/use-verify-code';
import { failureText } from '@/lib/api/failure-text';
import { formatPhone } from '@/lib/format';
import { lockedText, type SentCode } from './mobile-form';
import { OtpInput } from './otp-input';
import { PageHeading } from './page-heading';

const link =
  'text-primary font-medium underline-offset-4 hover:underline disabled:opacity-60 disabled:no-underline';

/** The 6-digit code from the SMS. Sent by itself when the last digit is in. */
export function CodeForm({
  sent,
  onChangeNumber,
  onOpened,
  onVendorExists
}: {
  sent: SentCode;
  onChangeNumber: () => void;
  onOpened: (opened: OpenedApplication) => void;
  onVendorExists: () => void;
}) {
  const { phone } = sent;
  const verify = useVerifyCode();
  const request = useRequestCode();
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [lock, setLock] = useState<{ until: number; text: string } | null>(null);
  const [resendAt, setResendAt] = useState(sent.resendAt);
  const locked = useCountdown(lock?.until) > 0;
  const resendIn = useCountdown(resendAt);

  function setLocked(seconds: number) {
    setCode('');
    setProblem(null);
    setLock({ until: Date.now() + seconds * 1000, text: lockedText(seconds) });
  }

  async function check(value: string) {
    if (verify.isPending || locked) return;
    setProblem(null);
    setNotice(null);
    try {
      onOpened(await verify.mutateAsync({ phone, code: value }));
    } catch (error) {
      const wait = error instanceof ApiError ? (error.retryAfter ?? 900) : 0;
      switch (error instanceof ApiError ? error.code : '') {
        case 'VENDOR_LOGIN_EXISTS':
          return onVendorExists();
        case 'OTP_INVALID':
        case 'VALIDATION_FAILED':
          return setProblem(wrongCodeText((error as ApiError).message));
        case 'OTP_EXPIRED':
          return setProblem('This code has expired. Send a new one.');
        case 'OTP_LOCKED':
          return setLocked(wait);
        default:
          setProblem(failureText('check the code', error));
      }
    }
  }

  async function resend() {
    setProblem(null);
    setNotice(null);
    setCode('');
    try {
      const again = await request.mutateAsync(phone);
      setResendAt(Date.parse(again.resend_available_at));
      setNotice('We sent a new code. The old one no longer works.');
    } catch (error) {
      const wait = error instanceof ApiError ? (error.retryAfter ?? 60) : 0;
      if (error instanceof ApiError && error.code === 'OTP_LOCKED') return setLocked(wait);
      if (error instanceof ApiError && error.status === 429) {
        setResendAt(Date.now() + wait * 1000);
        return setProblem(`Too many codes were sent. Try again in ${minutesText(wait)}.`);
      }
      setProblem(failureText('send a new code', error));
    }
  }

  return (
    <form
      noValidate
      className='flex flex-col gap-4'
      onSubmit={(e) => {
        e.preventDefault();
        if (code.length === 6) void check(code);
        else setProblem('Enter all 6 digits');
      }}
    >
      <PageHeading title='Enter the code'>
        We sent a 6-digit code to {formatPhone(phone)}.{' '}
        <button type='button' className={link} onClick={onChangeNumber}>
          Change number
        </button>
      </PageHeading>
      {locked && lock && <FormAlert tone='warning'>{lock.text}</FormAlert>}
      {notice && <FormAlert tone='success'>{notice}</FormAlert>}
      <OtpInput
        value={code}
        onChange={(value) => {
          setCode(value);
          setProblem(null);
        }}
        onComplete={(value) => void check(value)}
        disabled={locked || verify.isPending}
        invalid={problem !== null}
        describedBy='code-problem'
      />
      {problem && (
        <p id='code-problem' role='alert' className='text-destructive text-sm'>
          {problem}
        </p>
      )}
      <Button
        type='submit'
        size='lg'
        className='h-11 w-full'
        loading={verify.isPending}
        disabled={locked}
      >
        Continue
      </Button>
      {!locked && (
        <p className='text-muted-foreground text-sm'>
          {resendIn > 0 ? (
            `Send a new code in ${formatSeconds(resendIn)}`
          ) : (
            <button
              type='button'
              className={link}
              disabled={request.isPending}
              onClick={() => void resend()}
            >
              Send a new code
            </button>
          )}
        </p>
      )}
    </form>
  );
}

/** The backend says "... 4 attempts left." in its text. */
function wrongCodeText(detail: string): string {
  const left = /(\d+) attempts? left/.exec(detail)?.[1];
  if (!left) return 'That code is wrong.';
  return `That code is wrong. ${left} ${left === '1' ? 'try' : 'tries'} left.`;
}
