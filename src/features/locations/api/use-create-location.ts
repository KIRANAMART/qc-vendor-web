'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { LocationPayload } from '../lib/values';
import { useRefreshLocations } from './use-refresh-locations';

/** POST /partners/locations. A new location is switched off. */
export function useCreateLocation() {
  const refresh = useRefreshLocations();
  return useMutation({
    mutationFn: async (body: LocationPayload) =>
      (await unwrap(browserApi().POST('/partners/locations', { body }))).data,
    onSuccess: refresh
  });
}
