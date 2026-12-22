'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { onboardingKeys } from './keys';

/** POST /partners/application/start-new, after a reject: details are copied, files are not. */
export function useStartNewApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    // A reload that is still running must not put the old answer over the new one.
    onMutate: () => queryClient.cancelQueries({ queryKey: onboardingKeys.application }),
    mutationFn: async () =>
      (await unwrap(browserApi().POST('/partners/application/start-new'))).data,
    onSuccess: (application) => queryClient.setQueryData(onboardingKeys.application, application)
  });
}
