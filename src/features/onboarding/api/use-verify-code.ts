'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { OwnApplication } from '../types';
import { onboardingKeys } from './keys';
import { registrationFetch } from './registration-fetch';

export interface OpenedApplication {
  /** false = "Welcome back". */
  is_new: boolean;
  application: OwnApplication;
}

/** The right code starts an application or opens the last one of this number. */
export function useVerifyCode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { phone: string; code: string }) =>
      (await registrationFetch<{ data: OpenedApplication }>('otp/verify', input)).data,
    onSuccess: ({ application }) =>
      queryClient.setQueryData(onboardingKeys.application, application)
  });
}
