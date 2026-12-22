'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { useRefreshLocations } from './use-refresh-locations';

/** DELETE /partners/locations/{id}: only switched off and without open orders (409 else). */
export function useRemoveLocation(id: string) {
  const refresh = useRefreshLocations();
  return useMutation({
    mutationFn: () =>
      unwrap(
        browserApi().DELETE('/partners/locations/{vendorLocation}', {
          params: { path: { vendorLocation: id } }
        })
      ),
    onSuccess: refresh
  });
}
