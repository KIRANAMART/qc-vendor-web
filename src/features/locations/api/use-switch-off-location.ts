'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { useRefreshLocations } from './use-refresh-locations';

/** POST /partners/locations/{id}/switch-off: no new orders until it is switched on again; open ones go on. */
export function useSwitchOffLocation(id: string) {
  const refresh = useRefreshLocations();
  return useMutation({
    mutationFn: async () =>
      (
        await unwrap(
          browserApi().POST('/partners/locations/{vendorLocation}/switch-off', {
            params: { path: { vendorLocation: id } }
          })
        )
      ).data,
    // Also after a failure: the switch then shows what is true on the server.
    onSettled: refresh
  });
}
