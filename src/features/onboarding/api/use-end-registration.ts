'use client';

import { useMutation } from '@tanstack/react-query';
import { registrationFetch } from './registration-fetch';

/** "Exit": ends the session on this device. Coming back needs a new code. */
export function useEndRegistration() {
  return useMutation({ mutationFn: () => registrationFetch<void>('logout') });
}
