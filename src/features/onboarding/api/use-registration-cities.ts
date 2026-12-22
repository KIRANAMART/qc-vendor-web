'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { onboardingKeys } from './keys';

/** GET /stores/cities: live and coming soon cities. */
export function useRegistrationCities() {
  return useQuery({
    queryKey: onboardingKeys.cities,
    queryFn: async () => (await unwrap(browserApi().GET('/stores/cities'))).data,
    staleTime: 10 * 60_000
  });
}
