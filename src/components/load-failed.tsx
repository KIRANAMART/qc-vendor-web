'use client';

import { Button } from '@kiranamart/ui-web';
import { FormAlert } from '@/features/auth/components/form-alert';
import { failureText } from '@/lib/api/failure-text';

/** "Couldn't load your locations. Check your internet…" with Try again. */
export function LoadFailed({
  what,
  error,
  onRetry
}: {
  what: string;
  error: unknown;
  onRetry: () => void;
}) {
  return (
    <div className='flex flex-col items-start gap-3'>
      <FormAlert className='w-full'>{failureText(`load ${what}`, error)}</FormAlert>
      <Button variant='outline' size='lg' onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
