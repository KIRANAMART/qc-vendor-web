import { useMutation } from '@tanstack/react-query';
import { authFetch } from './auth-fetch';

/** Ends this device's session (other devices stay signed in). */
export function useLogout() {
  return useMutation({ mutationFn: () => authFetch('logout') });
}
