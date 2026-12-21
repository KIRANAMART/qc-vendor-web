import { useMutation } from '@tanstack/react-query';
import type { VendorUser } from '@/lib/auth/types';
import type { LoginInput } from '../schemas/login';
import { authFetch } from './auth-fetch';

export interface LoginResponse {
  user: VendorUser;
  /** Owner/Manager: "/", Packer: "/orders". */
  home: string;
}

export function useLogin() {
  return useMutation({
    mutationFn: (input: LoginInput) => authFetch<LoginResponse>('login', { body: input })
  });
}
