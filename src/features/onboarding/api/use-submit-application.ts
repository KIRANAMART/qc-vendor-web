'use client';

import type { components } from '@kiranamart/api-vendor';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { onboardingKeys } from './keys';

/** POST /partners/application/submit: the first submit (with both ticks) and "Send again". */
export function useSubmitApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    // A reload that is still running must not put the old answer over the new one.
    onMutate: () => queryClient.cancelQueries({ queryKey: onboardingKeys.application }),
    mutationFn: async (body: components['schemas']['SubmitApplicationRequest'] = {}) =>
      (await unwrap(browserApi().POST('/partners/application/submit', { body }))).data,
    onSuccess: (application) => queryClient.setQueryData(onboardingKeys.application, application)
  });
}
