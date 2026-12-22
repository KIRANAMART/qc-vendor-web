'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { useRefreshLocations } from './use-refresh-locations';

/** POST /partners/locations/{id}/switch-on: takes new orders from now, within its hours. */
export function useSwitchOnLocation(id: string) {
  const refresh = useRefreshLocations();
  return useMutation({
    mutationFn: async () =>
      (
        await unwrap(
          browserApi().POST('/partners/locations/{vendorLocation}/switch-on', {
            params: { path: { vendorLocation: id } }
          })
        )
      ).data,
    // Also after a failure: the switch then shows what is true on the server.
    onSettled: refresh
  });
}
