'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';

/** POST /partners/registration/otp/request: SMS with a 6-digit code. Never tells who is a vendor. */
export function useRequestCode() {
  return useMutation({
    mutationFn: async (phone: string) =>
      (await unwrap(browserApi().POST('/partners/registration/otp/request', { body: { phone } })))
        .data
  });
}
