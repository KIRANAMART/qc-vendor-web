'use client';

import { useAppForm } from '@kiranamart/ui-web';
import { useState } from 'react';
import { MobileField } from '@/components/form/mobile-field';
import { FormAlert } from '@/features/auth/components/form-alert';
import { minutesText } from '@/features/auth/components/error-text';
import { formatClock } from '@/features/auth/hooks/use-countdown';
import { ApiError } from '@/lib/api/api-error';
import { useRequestCode } from '../api/use-request-code';
import { failureText } from '@/lib/api/failure-text';
import { mobileSchema } from '../schemas/mobile';

export interface SentCode {
  /** +91XXXXXXXXXX */
  phone: string;
  /** Epoch ms: "Send a new code" shows from here on. */
  resendAt: number;
}

/** The owner's mobile number. It becomes the login after approval. */
export function MobileForm({ onSent }: { onSent: (sent: SentCode) => void }) {
  const request = useRequestCode();
  const [failure, setFailure] = useState<string | null>(null);

  const form = useAppForm({
    defaultValues: { phone: '' },
    validators: { onSubmit: mobileSchema },
    onSubmit: async ({ value }) => {
      setFailure(null);
      const { phone } = mobileSchema.parse(value);
      try {
        const sent = await request.mutateAsync(phone);
        onSent({ phone, resendAt: Date.parse(sent.resend_available_at) });
      } catch (error) {
        const wait = error instanceof ApiError ? (error.retryAfter ?? 60) : 0;
        const code = error instanceof ApiError ? error.code : '';
        // "Change number" and back to the same one: the code from a moment ago still works.
        if (code === 'OTP_RESEND_TOO_SOON') {
          return onSent({ phone, resendAt: Date.now() + wait * 1000 });
        }
        if (code === 'OTP_LOCKED') return setFailure(lockedText(wait));
        if (code === 'VALIDATION_FAILED') return setFailure((error as ApiError).message);
        if (error instanceof ApiError && error.status === 429) {
          return setFailure(`Too many codes were sent. Try again in ${minutesText(wait)}.`);
        }
        setFailure(failureText('send the code', error));
      }
    }
  });

  return (
    <form
      noValidate
      className='flex flex-col gap-4'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      {failure && <FormAlert>{failure}</FormAlert>}
      <form.AppField
        name='phone'
        children={() => (
          <MobileField
            label='Your mobile number'
            autoComplete='tel-national'
            description="The owner's number. It becomes your login."
          />
        )}
      />
      <form.AppForm>
        <form.SubmitButton size='lg' className='h-11 w-full'>
          Send code
        </form.SubmitButton>
      </form.AppForm>
    </form>
  );
}

/** "Too many wrong codes. Try again in 15 min, at 10:57 AM." */
export const lockedText = (seconds: number) =>
  `Too many wrong codes. Try again in ${minutesText(seconds)}, at ${formatClock(new Date(Date.now() + seconds * 1000))}.`;
