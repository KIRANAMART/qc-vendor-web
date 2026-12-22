'use client';

import { Button } from '@kiranamart/ui-web';
import { formatPhone } from '../lib/format';

/** Saved time, whose application this is, and the way out. Phones show only Exit. */
export function SessionHeader({
  phone,
  saved,
  exitLabel = 'Exit',
  disabled,
  onExit
}: {
  phone: string;
  saved?: string;
  exitLabel?: string;
  disabled?: boolean;
  onExit: () => void;
}) {
  return (
    <>
      {saved && <span className='hidden sm:inline'>{saved}</span>}
      <span className='hidden md:inline'>{formatPhone(phone)}</span>
      <Button type='button' variant='outline' size='lg' disabled={disabled} onClick={onExit}>
        <span className='md:hidden'>Exit</span>
        <span className='hidden md:inline'>{exitLabel}</span>
      </Button>
    </>
  );
}
