'use client';

import { toast } from '@kiranamart/ui-web';
import { useState } from 'react';
import { useEndRegistration } from '../api/use-end-registration';
import { failureText } from '@/lib/api/failure-text';
import { REGISTER_PATH } from '../lib/paths';

/** Ends the session on this device and opens the start page with "your application is saved". */
export function useExit() {
  const end = useEndRegistration();
  const [exiting, setExiting] = useState(false);
  async function exit() {
    setExiting(true);
    try {
      await end.mutateAsync();
      // A full load, so nothing of the application stays in memory on a shared phone.
      window.location.assign(`${REGISTER_PATH}?reason=saved`);
    } catch (error) {
      setExiting(false);
      toast.error(failureText('exit', error));
    }
  }
  return { exit, exiting };
}
