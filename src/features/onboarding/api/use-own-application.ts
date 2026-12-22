'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { onboardingKeys } from './keys';

/** GET /partners/application: the form and the status page. The session decides which application. */
export function useOwnApplication() {
  return useQuery({
    queryKey: onboardingKeys.application,
    queryFn: async () => (await unwrap(browserApi().GET('/partners/application'))).data
  });
}
