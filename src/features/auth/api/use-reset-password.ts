import { useMutation } from '@tanstack/react-query';
import { authFetch } from './auth-fetch';

export function useResetPassword() {
  return useMutation({
    mutationFn: (input: { token: string; password: string }) =>
      authFetch('password/reset', { body: input })
  });
}
